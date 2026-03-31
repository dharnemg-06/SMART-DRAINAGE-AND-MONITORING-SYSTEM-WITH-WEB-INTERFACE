# IoT Integration Guide - Smart Drainage System

## System Architecture

```
Arduino (Ultrasonic Sensor on COM4)
    ↓ Serial @ 9600 baud
Express.js Server (localhost:3000)
    ↓ HTTP POST
Next.js Dashboard API (localhost:3000/api/iot/*)
    ↓ Receives & Displays
Dashboard Frontend (http://localhost:3000)

ESP32 (Gas Sensor + Relay Controller)
    ↓ HTTP POST (periodically)
Next.js API Dashboard
```

## Setup Steps

### 1️⃣ Arduino Setup
- **File**: `try_2/arduino-code.ino`
- **Sensor**: Ultrasonic (HC-SR04)
- **COM Port**: COM4
- **Baud Rate**: 9600
- Sends distance data via serial

### 2️⃣ Express.js Server (Bridge)
- **File**: `try_2/express.js`
- **Purpose**: Reads Arduino serial data → Sends to Next.js API → Passes to ESP32
- **Ports**: 
  - Serial: COM4 (9600 baud)
  - Express: http://localhost:3000
  - Forwards to: Next.js API
  - And to: ESP32 at 10.89.220.52

**Start Express.js:**
```bash
cd try_2
npm install  # If needed: serialport, @serialport/parser-readline, axios, express
node express.js
```

### 3️⃣ Smart Drainage System (Next.js Dashboard)
- **Folder**: `smart-drainage-system/`
- **API Endpoints Created**:
  - `POST /api/iot/distance` - Receive Arduino distance data
  - `GET /api/iot/distance` - Get latest distance
  - `POST /api/iot/esp32` - Receive ESP32 sensor data
  - `GET /api/iot/esp32` - Get latest ESP32 data
  - `GET /api/iot/status` - Get combined status

**Start Next.js Dashboard:**
```bash
cd smart-drainage-system
npm install  # Install dependencies
npm run dev  # Start development server
```

Open: http://localhost:3000

### 4️⃣ ESP32 Configuration

**Update the sketch** (`esp32-updated.ino`):

1. Set your WiFi credentials:
```cpp
const char* ssid = "YOUR_WIFI_NAME";
const char* password = "YOUR_WIFI_PASSWORD";
```

2. Get your laptop's IP address:
```powershell
ipconfig  # Look for IPv4 Address
```

3. Update dashboard URL in ESP32 code:
```cpp
const char* dashboardURL = "http://192.168.X.X:3000/api/iot/esp32";
```

4. Upload to ESP32 using Arduino IDE

### 5️⃣ Test the Integration

#### Test Express.js:
```bash
# Terminal 1: Start Express
cd try_2
node express.js

# You should see:
# ✅ Serial port COM4 opened at 9600 baud
# 📏 Distance from Arduino: [value] cm
# ✅ Data sent to Dashboard API
```

#### Test Next.js Dashboard:
```bash
# Terminal 2: Start Dashboard
cd smart-drainage-system
npm run dev

# Visit: http://localhost:3000
```

#### Test via API directly:
```powershell
# Test /api/iot/distance endpoint
curl -X POST http://localhost:3000/api/iot/distance `
  -H "Content-Type: application/json" `
  -d '{"distance": 50}'

# Get latest distance
curl http://localhost:3000/api/iot/distance

# Get IoT status
curl http://localhost:3000/api/iot/status
```

## Data Flow Example

1. **Arduino** reads distance: `50 cm`
2. **Sends** to COM4 (serial)
3. **Express.js** receives via serial parser
4. **Express.js** posts to: `POST /api/iot/distance` with `{distance: 50}`
5. **Next.js API** stores data:
   - `distance: 50`
   - `waterLevel: 100` (calculated)
   - `relayStatus: ON` (if distance < 10cm)
6. **Dashboard** displays real-time data
7. **ESP32** periodically sends gas/relay status to `POST /api/iot/esp32`
8. **Dashboard** updates all sensor values

## API Response Format

### Distance Data (Arduino):
```json
{
  "success": true,
  "message": "Distance data received",
  "data": {
    "distance": 50,
    "sensorId": "Arduino-UltraSonic",
    "lastUpdate": "2026-02-06T10:30:45.123Z",
    "waterLevel": 100,
    "status": "active",
    "relayStatus": "ON"
  }
}
```

### ESP32 Data:
```json
{
  "success": true,
  "message": "ESP32 data received",
  "data": {
    "gasLevel": 2500,
    "gasThreshold": 5000,
    "relayGasStatus": "OFF",
    "relayUltraStatus": "ON",
    "temperature": 28.5,
    "humidity": 65,
    "gasDetected": false,
    "lastUpdate": "2026-02-06T10:30:45.123Z"
  }
}
```

### Combined Status:
```json
{
  "success": true,
  "timestamp": "2026-02-06T10:30:45.123Z",
  "devices": {
    "arduino": {
      "type": "Ultrasonic Distance Sensor",
      "data": { ... }
    },
    "esp32": {
      "type": "Environmental & Relay Controller",
      "data": { ... }
    }
  }
}
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| No serial data | Check COM port in `express.js` matches Arduino |
| Express won't connect to Arduino | Verify baud rate 9600 and USB driver |
| Dashboard not updating | Ensure Next.js is running on port 3000 |
| ESP32 can't reach dashboard | Check WiFi IP matches in ESP32 code |
| Relay not responding | Verify ESP32 GPIO pins 13, 16 are correct |

## File Locations

```
impactx/
├── try_2/
│   ├── express.js (Bridge server)
│   └── arduino-code.ino (Arduino sketch)
├── smart-drainage-system/ (Next.js Dashboard)
│   ├── app/
│   │   ├── api/iot/
│   │   │   ├── distance/route.ts (Arduino endpoint)
│   │   │   ├── esp32/route.ts (ESP32 endpoint)
│   │   │   └── status/route.ts (Combined status)
│   │   └── dashboard/
│   ├── package.json
│   └── ...
└── esp32-updated.ino (Updated ESP32 sketch)
```

## Next Steps

1. **Database Integration**: Replace in-memory storage with MongoDB for persistent data
2. **Real-time Updates**: Add WebSocket support for live dashboard updates
3. **Historical Data**: Implement data logging and charts
4. **Alerts**: Set up notification system when thresholds exceeded
5. **Mobile App**: Build mobile interface for monitoring on-the-go

---

**Status**: ✅ System ready for testing
**Last Updated**: February 6, 2026
