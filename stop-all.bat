@echo off
title Stop All Services
color 0C

echo ================================================
echo   Stopping all Distributed IMS services...
echo ================================================
echo.

:: Kill all node processes started by this project
:: This closes ALL node processes on the machine - fine for dev
taskkill /f /im node.exe >nul 2>&1

if %errorlevel% equ 0 (
    echo   All Node.js services stopped.
) else (
    echo   No Node.js services were running.
)

echo.
echo ================================================
echo   All services stopped.
echo   Run start-all.bat to restart.
echo ================================================
echo.
pause