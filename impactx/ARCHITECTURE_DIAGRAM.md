# System Architecture Diagram

## Complete IoT Integration Flow

```
╔════════════════════════════════════════════════════════════════════════╗
║                     SMART DRAINAGE IoT SYSTEM                         ║
╚════════════════════════════════════════════════════════════════════════╝

                          DATA SOURCES
                          ═════════════

    ┌─────────────────────────────────────────────────────────────┐
    │  ARDUINO UNO                          ESP32                 │
    │  ──────────                          ─────                  │
    │  • HC-SR04 Ultrasonic                • MQ Gas Sensor        │
    │    (Distance: 0-200cm)                 (Analog: 0-4096)     │
    │  • Serial TX on Pin 1                • 2x Relay Pins        │
    │  • Baud: 9600                        • WiFi Module          │
    │  • Connected to COM4                 • IP: 10.89.220.52     │
    └──────────────┬──────────────────────────┬────────────────────┘
                   │                          │
                   │ Serial Data              │ WebServer (Port 80)
                   │ @ 9600 baud              │ GET /distance
                   │                          │
                   ▼                          ▼
    ╔═══════════════════════════════════════════════════════════════╗
    │   EXPRESS.JS Bridge Server (Node.js)                         │
    ├───────────────────────────────────────────────────────────────┤
    │  • Reads Arduino serial port COM4                            │
    │  • Parses distance values                                    │
    │  • Sends to Next.js API                                      │
    │  • Forwards to ESP32 relay control                           │
    │  • Runs on Port 3000 (localhost:3000)                        │
    └──────────────┬────────┬──────────────────────────────────────┘
                   │        │
                   │ HTTP   │ HTTP GET
                   │ POST   │ /distance
                   │        │
                   ▼        ▼
    ╔═══════════════════════════════════════════════════════════════╗
    │       NEXT.JS API (localhost:3000/api/iot/*)                │
    ├───────────────────────────────────────────────────────────────┤
    │  POST /api/iot/distance                                      │
    │  • Receives: {distance: 50, sensorId: "Arduino-UltraSonic"}  │
    │  • Stores in memory                                          │
    │  • Calculates waterLevel & status                            │
    │  • Returns: {distance, waterLevel, relayStatus}              │
    │                      │                                        │
    │  POST /api/iot/esp32                                         │
    │  • Receives: {gasLevel, temperature, humidity}               │
    │  • Stores sensor data                                        │
    │  • Triggers alerts if thresholds exceeded                    │
    │                      │                                        │
    │  GET /api/iot/status                                         │
    │  • Returns combined status of all devices                    │
    └──────────────┬────────────────────────────────────────────────┘
                   │
                   │ Real-time Data
                   │
                   ▼
    ╔═══════════════════════════════════════════════════════════════╗
    │     NEXT.JS FRONTEND (React Dashboard)                      │
    ├───────────────────────────────────────────────────────────────┤
    │  Dashboard Features:                                         │
    │  ✓ Real-time distance display                               │
    │  ✓ Water level visualization (charts)                       │
    │  ✓ Gas sensor monitoring                                    │
    │  ✓ Relay status indicators                                  │
    │  ✓ Alert management system                                  │
    │  ✓ Historical data & trends                                 │
    │  ✓ Sensor status grid                                       │
    │  ✓ Temperature & humidity monitoring                        │
    │                                                              │
    │  URL: http://localhost:3000                                 │
    └──────────────┬────────────────────────────────────────────────┘
                   │
                   │ User Interface
                   │
                   ▼
    ┌──────────────────────────────────┐
    │  Web Browser                     │
    │  http://localhost:3000           │
    │  ┌────────────────────────────┐ │
    │  │  Dashboard                 │ │
    │  │  ┌──────────────────────┐  │ │
    │  │  │ Distance: 45 cm      │  │ │
    │  │  │ Water Level: 90%     │  │ │
    │  │  │ Gas: Safe (2500)     │  │ │
    │  │  │ Temp: 28°C, Hum: 65% │ │ │
    │  │  │ Relay: ON            │  │ │
    │  │  └──────────────────────┘  │ │
    │  └────────────────────────────┘ │
    └──────────────────────────────────┘
```

## Data Flow Timeline

```
TIME    COMPONENT           EVENT
────────────────────────────────────────────────────────────────
 T0     Arduino             Reads distance: 45 cm
        
 T+50ms Arduino             Sends "45\n" via Serial (COM4)

 T+100ms Express.js         Receives data from serial
         Express.js         Parses: distance = 45
         Express.js         Logs: "📏 Distance from Arduino: 45 cm"
         
 T+150ms Express.js         POST to /api/iot/distance
                            Body: {distance: 45}
                            
 T+200ms Next.js API        Receives POST request
         Next.js API        Stores: distance=45
         Next.js API        Calculates: waterLevel = 90%
         Next.js API        Checks: if distance<10 → relayStatus="ON"
         Next.js API        Returns: {success: true, data: {...}}
         
 T+250ms Express.js         Receives API response ✅
         Express.js         Also sends to ESP32:
                            GET /distance?distance=45
                            
 T+300ms ESP32              Receives HTTP request
         ESP32              Updates RELAY_ULTRA pin (GPIO-16)
         ESP32              If distance < 10 → digitalWrite(LOW)
         ESP32              Returns: "OK" (HTTP 200)
         
 T+350ms Express.js         Receives ESP32 response ✅
         
 T+400ms ESP32              Periodically (every 5 sec) sends:
                            POST /api/iot/esp32
                            Body: {gasLevel: 2500, temp: 28, humidity: 65}
                            
 T+450ms Next.js API        Receives ESP32 data
         Next.js API        Stores environmental data
         
 T+500ms Next.js Frontend   Fetches latest data from APIs
         Next.js Frontend   Updates Dashboard UI in real-time
         React              Re-renders components
                            
 T+550ms Browser            Shows updated sensor values
         User               Sees live data on dashboard ✨
```

## API Request/Response Examples

### 1. Arduino Distance Data

```http
POST /api/iot/distance HTTP/1.1
Host: localhost:3000
Content-Type: application/json

{
  "distance": 45,
  "sensorId": "Arduino-UltraSonic",
  "timestamp": "2026-02-06T10:30:45.123Z"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Distance data received",
  "data": {
    "distance": 45,
    "sensorId": "Arduino-UltraSonic",
    "lastUpdate": "2026-02-06T10:30:45.123Z",
    "waterLevel": 90,
    "status": "active",
    "relayStatus": "OFF"
  }
}
```

### 2. ESP32 Environmental Data

```http
POST /api/iot/esp32 HTTP/1.1
Host: localhost:3000
Content-Type: application/json

{
  "gasLevel": 2500,
  "temperature": 28.5,
  "humidity": 65,
  "relayGasStatus": "OFF",
  "relayUltraStatus": "OFF"
}
```

**Response:**
```json
{
  "success": true,
  "message": "ESP32 data received",
  "data": {
    "gasLevel": 2500,
    "gasThreshold": 5000,
    "relayGasStatus": "OFF",
    "relayUltraStatus": "OFF",
    "temperature": 28.5,
    "humidity": 65,
    "gasDetected": false,
    "lastUpdate": "2026-02-06T10:30:45.123Z"
  }
}
```

### 3. Combined Status

```http
GET /api/iot/status HTTP/1.1
Host: localhost:3000
```

**Response:**
```json
{
  "success": true,
  "timestamp": "2026-02-06T10:30:45.123Z",
  "devices": {
    "arduino": {
      "type": "Ultrasonic Distance Sensor",
      "data": {
        "distance": 45,
        "waterLevel": 90,
        "relayStatus": "OFF",
        "status": "active"
      }
    },
    "esp32": {
      "type": "Environmental & Relay Controller",
      "data": {
        "gasLevel": 2500,
        "temperature": 28.5,
        "humidity": 65,
        "relayGasStatus": "OFF",
        "relayUltraStatus": "OFF"
      }
    }
  }
}
```

## Relay Control Logic

```
                        RELAY CONTROL DECISION TREE
                        ═════════════════════════

                     Is distance received?
                            │
                    ┌───────┴────────┐
                    │                │
                   NO               YES
                    │                │
              Relay OFF         Is distance < 10cm?
                                   │
                            ┌──────┴──────┐
                           YES            NO
                            │              │
                       Relay ON       Relay OFF
                            │              │
                            └──────┬───────┘
                                   │
                    Return: {relayStatus: "ON/OFF"}
                                   │
                                   ▼
                            Update Dashboard
                                   │
                                   ▼
                            Update ESP32 GPIO-16
```

---

**Generated**: February 6, 2026  
**Status**: Integration Complete ✅
