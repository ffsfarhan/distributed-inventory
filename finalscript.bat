@echo off
title Device 2 (Windows) - Logger + Coordinator
color 0A

echo ================================================
echo   DEVICE 2 - WINDOWS
echo   Logger      :4000
echo   Coordinator :3001
echo ================================================
echo.

:: ── SET DEVICE 1 IP HERE ─────────────────────────
:: Run "hostname -I" on Ubuntu (Device 1) to get this
set DEVICE1_IP=192.168.1.10
:: ─────────────────────────────────────────────────

:: Auto-detect Device 2's own IP
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address"') do (
    set DEVICE2_IP=%%a
    goto :found
)
:found
set DEVICE2_IP=%DEVICE2_IP: =%

echo Device 2 IP (Windows): %DEVICE2_IP%
echo Device 1 IP (Ubuntu):  %DEVICE1_IP%
echo.
echo Tell Device 1 to set DEVICE2_IP=%DEVICE2_IP% in the script
echo.

:: Check MongoDB
echo Checking MongoDB...
mongosh --eval "db.adminCommand('ping')" --quiet >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: MongoDB is not running!
    echo Start: net start MongoDB
    echo Or:    mongod --dbpath "C:\data\db"
    pause
    exit /b 1
)
echo MongoDB OK
echo.

:: Open firewall
echo Opening firewall ports...
netsh advfirewall firewall add rule name="IMS-Logger" dir=in action=allow protocol=TCP localport=4000 >nul 2>&1
netsh advfirewall firewall add rule name="IMS-Coordinator" dir=in action=allow protocol=TCP localport=3001 >nul 2>&1
echo Ports 4000, 3001 opened OK
echo.

:: Start Logger
echo [1/2] Starting Logger on port 4000...
start "Logger :4000" cmd /k "cd /d %~dp0logger && npm run dev"
timeout /t 3 /nobreak >nul

:: Start Coordinator
:: WAREHOUSE_URLS points to all 3 warehouses on Device 1 (Ubuntu)
echo [2/2] Starting Coordinator on port 3001...
start "Coordinator :3001" cmd /k "cd /d %~dp0coordinator && set PORT=3001&& set MONGO_URI=mongodb://localhost:27017/coordinator&& set LOGGER_URL=http://localhost:4000&& set WAREHOUSE_URLS=http://%DEVICE1_IP%:5001,http://%DEVICE1_IP%:5002,http://%DEVICE1_IP%:5003&& set PREPARE_TIMEOUT_MS=15000&& set COMMIT_TIMEOUT_MS=15000&& npm run dev"

echo.
echo ================================================
echo   Device 2 (Windows) services running:
echo   Logger      → http://%DEVICE2_IP%:4000/health
echo   Coordinator → http://%DEVICE2_IP%:3001/health
echo.
echo   Coordinator will reach warehouses at:
echo   Warehouse A → http://%DEVICE1_IP%:5001  (Device 1)
echo   Warehouse B → http://%DEVICE1_IP%:5002  (Device 1)
echo   Warehouse C → http://%DEVICE1_IP%:5003  (Device 1)
echo.
echo   NOW start Device 1 Ubuntu:
echo   ./final-device1-ubuntu.sh
echo.
echo   Then seed warehouses on Device 1:
echo   curl -X POST http://localhost:5001/inventory/seed
echo   curl -X POST http://localhost:5002/inventory/seed
echo   curl -X POST http://localhost:5003/inventory/seed
echo ================================================
pause