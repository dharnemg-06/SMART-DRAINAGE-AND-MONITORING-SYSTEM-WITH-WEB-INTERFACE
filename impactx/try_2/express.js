const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');
const axios = require('axios');
const express = require('express');

/////////////////////////
// CONFIGURATION
/////////////////////////
const arduinoPortName = 'COM4'; // Your Arduino COM port
const baudRate = 9600;
const esp32Ip = '10.89.220.52';
const esp32Port = 80;
const ESP32_TIMEOUT = 5000; // 5 second timeout for HTTP requests

/////////////////////////
// EXPRESS SERVER
/////////////////////////
const app = express();
const SERVER_PORT = 3000;

let port = null;
let parser = null;
let serialConnected = false;

/////////////////////////
// OPEN SERIAL PORT WITH RETRY
/////////////////////////
function connectSerial() {
  try {
    port = new SerialPort({
      path: arduinoPortName,
      baudRate: baudRate,
      autoOpen: true
    });

    parser = port.pipe(new ReadlineParser({ delimiter: '\n' }));

    port.on('open', () => {
      serialConnected = true;
      console.log(`✅ Serial port ${arduinoPortName} opened at ${baudRate} baud`);
    });

    port.on('error', (err) => {
      serialConnected = false;
      console.error(`❌ Serial port error: ${err.message}`);
      console.log('Retrying in 5 seconds...');
      setTimeout(connectSerial, 5000);
    });

    port.on('close', () => {
      serialConnected = false;
      console.warn('⚠️ Serial port closed unexpectedly');
      setTimeout(connectSerial, 5000);
    });

    parser.on('error', (err) => {
      console.error(`❌ Parser error: ${err.message}`);
    });

    /////////////////////////
    // READ ARDUINO & SEND TO NEXT.JS API
    /////////////////////////
    parser.on('data', async (line) => {
      line = line.trim();
      
      // Validate numeric input
      if (line && !isNaN(line)) {
        const distance = parseInt(line);
        console.log(`📏 Distance from Arduino: ${distance} cm`);

        // Send to Next.js Dashboard API
        sendToNextAPI(distance);
      }
    });

  } catch (err) {
    console.error(`❌ Failed to open serial port: ${err.message}`);
    console.log('Retrying in 5 seconds...');
    setTimeout(connectSerial, 5000);
  }
}

/////////////////////////
// SEND DATA TO NEXT.JS API
/////////////////////////
async function sendToNextAPI(distance) {
  try {
    const url = `http://localhost:3000/api/iot/distance`;
    
    const response = await axios.post(url, {
      distance: distance,
      sensorId: 'Arduino-UltraSonic',
      timestamp: new Date().toISOString()
    }, {
      timeout: ESP32_TIMEOUT
    });

    if (response.data.success) {
      console.log(`✅ Data sent to Dashboard API`);
      // Also send to ESP32 if needed
      await sendToESP32(distance);
    }
  } catch (err) {
    if (err.code === 'ECONNABORTED') {
      console.error(`❌ Dashboard API timeout - Check if Next.js is running`);
    } else if (err.code === 'ECONNREFUSED') {
      console.error(`❌ Dashboard API refused connection - Make sure Next.js is running on port 3000`);
    } else {
      console.error(`❌ Failed to send to Dashboard: ${err.message}`);
    }
  }
}

/////////////////////////
// SEND DATA TO ESP32  
/////////////////////////
async function sendToESP32(distance) {
  try {
    const url = `http://${esp32Ip}:${esp32Port}/distance?distance=${distance}`;
    
    const response = await axios.get(url, {
      timeout: ESP32_TIMEOUT
    });

    console.log(`✅ ESP32 response: ${response.status}`);
  } catch (err) {
    if (err.code === 'ECONNABORTED') {
      console.error(`❌ ESP32 timeout (${ESP32_TIMEOUT}ms) - Check if ESP32 is reachable`);
    } else if (err.code === 'ECONNREFUSED') {
      console.error(`❌ ESP32 refused connection - Check IP: ${esp32Ip}:${esp32Port}`);
    } else if (err.code === 'ENOTFOUND') {
      console.error(`❌ ESP32 host not found: ${esp32Ip}`);
    } else {
      console.error(`❌ Failed to send to ESP32: ${err.message}`);
    }
  }
}

/////////////////////////
// EXPRESS ROUTES
/////////////////////////
app.get('/status', (req, res) => {
  res.json({
    server: 'running',
    serialConnected: serialConnected,
    esp32: `${esp32Ip}:${esp32Port}`,
    timestamp: new Date().toISOString()
  });
});

app.get('/test-esp32', async (req, res) => {
  const testDistance = req.query.distance || 50;
  console.log(`🧪 Testing ESP32 with distance: ${testDistance}`);
  
  try {
    await sendToESP32(parseInt(testDistance));
    res.json({ success: true, message: `Sent distance ${testDistance} to ESP32` });
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
});

/////////////////////////
// START EXPRESS SERVER
/////////////////////////
app.listen(SERVER_PORT, () => {
  console.log(`\n🚀 Express server running on http://localhost:${SERVER_PORT}`);
  console.log(`📊 Check status at http://localhost:${SERVER_PORT}/status`);
  console.log(`🧪 Test ESP32 at http://localhost:${SERVER_PORT}/test-esp32?distance=50\n`);
  
  // Connect to serial port after server starts
  connectSerial();
});

/////////////////////////
// GRACEFUL SHUTDOWN
/////////////////////////
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down gracefully...');
  if (port && port.isOpen) {
    port.close(() => {
      console.log('Serial port closed');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
});
