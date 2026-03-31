@echo off
echo ╔══════════════════════════════════════════════════════════════════╗
echo ║     Smart Drainage IoT System - Quick Start                      ║
echo ║     Arduino + ESP32 + Next.js Dashboard Integration             ║
echo ╚══════════════════════════════════════════════════════════════════╝
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    pause
    exit /b 1
)

echo ✅ Node.js found
echo.

REM Get the script directory
set SCRIPT_DIR=%~dp0

echo 📂 Setting up Express.js bridge server...
cd /d "%SCRIPT_DIR%try_2"
if not exist node_modules (
    echo Installing dependencies...
    call npm install
)
echo.

echo 📂 Setting up Next.js dashboard...
cd /d "%SCRIPT_DIR%smart-drainage-system"
if not exist node_modules (
    echo Installing dependencies...
    call npm install
)
echo.

echo ╔══════════════════════════════════════════════════════════════════╗
echo ║                    SETUP COMPLETE ✅                            ║
echo ╚══════════════════════════════════════════════════════════════════╝
echo.
echo Start servers in separate terminals:
echo.
echo 📡 Terminal 1 - Express.js Bridge:
echo    cd try_2
echo    node express.js
echo.
echo 🎨 Terminal 2 - Next.js Dashboard:
echo    cd smart-drainage-system
echo    npm run dev
echo.
echo 🌐 Then open: http://localhost:3000
echo.
echo 📋 For more info, see: IOT_INTEGRATION_GUIDE.md
echo.
pause
