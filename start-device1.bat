@echo off
title Device 1 - Warehouse A + B + Frontend
color 0A

echo ================================================
echo   DEVICE 1
echo   Warehouse A, Warehouse B, Frontend
echo ================================================
echo.

:: Get Device 1 local IP
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address"') do (
    set DEVICE1_IP=%%a
    goto :found
)
:found
set DEVICE1_IP=%DEVICE1_IP: =%
echo Device 1 IP: %DEVICE1_IP%
echo.

:: ── SET DEVICE 2 IP HERE ─────────────────────────
:: Change this to Device 2's actual IPv4 address
set DEVICE2_IP=192.168.1.20
:: ─────────────────────────────────────────────────

echo Using Device 2 IP: %DEVICE2_IP%
echo.

echo Checking MongoDB on Device 1...
mongosh --eval "db.adminCommand('ping')" --quiet >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: MongoDB is not running on Device 1!
    pause
    exit /b 1
)
echo       MongoDB OK
echo.

echo Testing connection to Device 2 services...
curl -s http://%DEVICE2_IP%:4000/health >nul 2>&1
if %errorlevel% equ 0 (
    echo   Logger on Device 2 reachable OK
) else (
    echo   WARNING: Cannot reach Logger at http://%DEVICE2_IP%:4000
    echo   Make sure Device 2 runs start-device2.bat FIRST
    echo.
    pause
)

curl -s http://%DEVICE2_IP%:3001/health >nul 2>&1
if %errorlevel% equ 0 (
    echo   Coordinator on Device 2 reachable OK
) else (
    echo   WARNING: Cannot reach Coordinator at http://%DEVICE2_IP%:3001
    echo   Make sure Device 2 runs start-device2.bat FIRST
    echo.
    pause
)
echo.

:: Warehouse A — points logger and coordinator to Device 2
echo [1/3] Starting Warehouse A on port 5001...
start "Warehouse-A :5001" cmd /k "cd /d %~dp0warehouse && set PORT=5001&& set WAREHOUSE_ID=warehouse-a&& set MONGO_URI=mongodb://localhost:27017/warehouse_a&& set LOGGER_URL=http://%DEVICE2_IP%:4000&& set COORDINATOR_URL=http://%DEVICE2_IP%:3001&& set PREPARE_DELAY_MS=5000&& npm run dev"
timeout /t 2 /nobreak >nul

:: Warehouse B — points logger and coordinator to Device 2
echo [2/3] Starting Warehouse B on port 5002...
start "Warehouse-B :5002" cmd /k "cd /d %~dp0warehouse && set PORT=5002&& set WAREHOUSE_ID=warehouse-b&& set MONGO_URI=mongodb://localhost:27017/warehouse_b&& set LOGGER_URL=http://%DEVICE2_IP%:4000&& set COORDINATOR_URL=http://%DEVICE2_IP%:3001&& set PREPARE_DELAY_MS=5000&& npm run dev"
timeout /t 2 /nobreak >nul

echo.
echo ================================================
echo   Waiting 5s then starting frontend...
echo ================================================
timeout /t 5 /nobreak >nul

:: Frontend — coordinator and logger are on Device 2
:: Update src/api/client.js baseURLs to point to Device 2 before running
echo [3/3] Starting Frontend on port 3000...
start "Frontend :3000" cmd /k "cd /d %~dp0frontend\dsfrontend && npm run dev"
timeout /t 8 /nobreak >nul
start http://localhost:3000

echo.
echo ================================================
echo   Device 1 services running:
echo   Warehouse A → http://%DEVICE1_IP%:5001/health
echo   Warehouse B → http://%DEVICE1_IP%:5002/health
echo   Frontend    → http://%DEVICE1_IP%:3000
echo.
echo   Connected to Device 2:
echo   Logger      → http://%DEVICE2_IP%:4000
echo   Coordinator → http://%DEVICE2_IP%:3001
echo.
echo   SEED Device 1 warehouses:
echo   curl -X POST http://localhost:5001/inventory/seed
echo   curl -X POST http://localhost:5002/inventory/seed
echo ================================================
pause