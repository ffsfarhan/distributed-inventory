@echo off
title Distributed Inventory Management System
color 0A

echo ================================================
echo   Distributed Inventory Management System
echo   Two-Phase Commit - Starting all services...
echo ================================================
echo.

:: ── Check if MongoDB is running ──────────────────
echo [1/6] Checking MongoDB...
mongosh --eval "db.adminCommand('ping')" --quiet >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: MongoDB is not running!
    echo Please start MongoDB first, then run this script again.
    echo.
    echo To start MongoDB: net start MongoDB
    echo Or run: mongod --dbpath "C:\data\db"
    pause
    exit /b 1
)
echo       MongoDB OK
echo.

:: ── Logger Service ────────────────────────────────
echo [2/6] Starting Logger Service on port 4000...
start "Logger Service :4000" cmd /k "cd /d %~dp0logger && echo Logger Service Starting... && npm run dev"
timeout /t 2 /nobreak >nul

:: ── Warehouse A ───────────────────────────────────
echo [3/6] Starting Warehouse A on port 5001...
start "Warehouse-A :5001" cmd /k "cd /d %~dp0warehouse && set PORT=5001&& set WAREHOUSE_ID=warehouse-a&& set MONGO_URI=mongodb://localhost:27017/warehouse_a&& set LOGGER_URL=http://localhost:4000&& set PREPARE_DELAY_MS=5000&& echo Warehouse A Starting... && npm run dev"
timeout /t 2 /nobreak >nul

:: ── Warehouse B ───────────────────────────────────
echo [4/6] Starting Warehouse B on port 5002...
start "Warehouse-B :5002" cmd /k "cd /d %~dp0warehouse && set PORT=5002&& set WAREHOUSE_ID=warehouse-b&& set MONGO_URI=mongodb://localhost:27017/warehouse_b&& set LOGGER_URL=http://localhost:4000&& set PREPARE_DELAY_MS=5000&& echo Warehouse B Starting... && npm run dev"
timeout /t 2 /nobreak >nul

:: ── Warehouse C ───────────────────────────────────
echo [5/6] Starting Warehouse C on port 5003...
start "Warehouse-C :5003" cmd /k "cd /d %~dp0warehouse && set PORT=5003&& set WAREHOUSE_ID=warehouse-c&& set MONGO_URI=mongodb://localhost:27017/warehouse_c&& set LOGGER_URL=http://localhost:4000&& set PREPARE_DELAY_MS=5000&& echo Warehouse C Starting... && npm run dev"
timeout /t 2 /nobreak >nul

:: ── Coordinator ───────────────────────────────────
echo [6/6] Starting Coordinator on port 3001...
start "Coordinator :3001" cmd /k "cd /d %~dp0coordinator && echo Coordinator Starting... && npm run dev"
timeout /t 3 /nobreak >nul

:: ── Wait for services to be ready then open frontend
echo.
echo ================================================
echo   All services launched! Waiting 5s for
echo   services to fully initialize...
echo ================================================
timeout /t 5 /nobreak

:: ── Frontend ──────────────────────────────────────
echo.
echo Starting Frontend on port 3000...
start "Frontend :3000" cmd /k "cd /d %~dp0frontend/dsfrontend && echo Frontend Starting... && npm run dev"

echo.
echo ================================================
echo   Services running:
echo   Logger      → http://localhost:4000/health
echo   Warehouse A → http://localhost:5001/health
echo   Warehouse B → http://localhost:5002/health
echo   Warehouse C → http://localhost:5003/health
echo   Coordinator → http://localhost:3001/health
echo   Frontend    → http://localhost:3000
echo ================================================
echo.
echo   DEMO MODE: 5 second delay enabled on all warehouses
echo   Submit two transactions simultaneously to demonstrate
echo   concurrent locking and race condition prevention.
echo ================================================
echo.
echo Opening dashboard in browser in 8 seconds...
timeout /t 8 /nobreak >nul
start http://localhost:3000

echo.
echo This window can be closed. All services are
echo running in their own terminal windows.
pause