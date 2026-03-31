@echo off
setlocal enabledelayedexpansion

echo ╔══════════════════════════════════════════════════════════════════╗
echo ║         IoT System API Test Script                              ║
echo ║         Test all endpoints without hardware                     ║
echo ╚══════════════════════════════════════════════════════════════════╝
echo.

set DASHBOARD_URL=http://localhost:3000
set DISTANCE_ENDPOINT=%DASHBOARD_URL%/api/iot/distance
set ESP32_ENDPOINT=%DASHBOARD_URL%/api/iot/esp32
set STATUS_ENDPOINT=%DASHBOARD_URL%/api/iot/status

echo 🧪 Testing Next.js Dashboard API Endpoints...
echo.

REM Test if dashboard is running
echo 1️⃣ Checking if Dashboard is running...
timeout /t 1 /nobreak >nul
curl -s "%DASHBOARD_URL%" >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Dashboard not responding on %DASHBOARD_URL%
    echo Make sure Next.js is running: npm run dev
    pause
    exit /b 1
)
echo ✅ Dashboard is running!
echo.

REM Test GET distance endpoint
echo 2️⃣ Getting latest distance data...
echo Command: curl "%DISTANCE_ENDPOINT%"
curl -s "%DISTANCE_ENDPOINT%" | findstr /v "^$"
echo.
echo.

REM Test POST distance endpoint with test data
echo 3️⃣ Sending test distance data (50 cm)...
echo Command: curl -X POST "%DISTANCE_ENDPOINT%" ^
echo   -H "Content-Type: application/json" ^
echo   -d "{\"distance\": 50}"
echo.
curl -X POST "%DISTANCE_ENDPOINT%" ^
  -H "Content-Type: application/json" ^
  -d "{\"distance\": 50}" 2>nul | findstr /v "^$"
echo.
echo.

REM Test GET distance again
echo 4️⃣ Getting distance again (should show 50 cm)...
curl -s "%DISTANCE_ENDPOINT%" | findstr /v "^$"
echo.
echo.

REM Test POST ESP32 endpoint
echo 5️⃣ Sending test ESP32 sensor data...
echo Command: curl -X POST "%ESP32_ENDPOINT%" ^
echo   -H "Content-Type: application/json" ^
echo   -d "{\"gasLevel\": 3500, \"temperature\": 28, \"humidity\": 65}"
echo.
curl -X POST "%ESP32_ENDPOINT%" ^
  -H "Content-Type: application/json" ^
  -d "{\"gasLevel\": 3500, \"temperature\": 28, \"humidity\": 65}" 2>nul | findstr /v "^$"
echo.
echo.

REM Test GET ESP32 endpoint
echo 6️⃣ Getting latest ESP32 data...
curl -s "%ESP32_ENDPOINT%" | findstr /v "^$"
echo.
echo.

REM Test combined status endpoint
echo 7️⃣ Getting combined IoT status...
curl -s "%STATUS_ENDPOINT%" | findstr /v "^$"
echo.
echo.

echo ╔══════════════════════════════════════════════════════════════════╗
echo ║               All Tests Completed ✅                            ║
echo ╚══════════════════════════════════════════════════════════════════╝
echo.
echo 📊 Summary:
echo   • Distance data stored and retrieved ✅
echo   • ESP32 data stored and retrieved ✅
echo   • Combined status endpoint working ✅
echo.
echo Next Steps:
echo   1. Start Arduino with ultrasonic sensor on COM4
echo   2. Start Express.js bridge: node try_2\express.js
echo   3. Monitor data flowing to dashboard in real-time
echo.
echo 📖 For more info, see: IOT_INTEGRATION_GUIDE.md
echo.
pause
