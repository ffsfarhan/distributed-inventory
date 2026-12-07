@echo off
title Update Frontend API URLs
color 0E

echo ================================================
echo   Update Frontend to point to Device 2
echo ================================================
echo.

:: ── SET DEVICE 2 IP HERE ─────────────────────────
set DEVICE2_IP=192.168.1.20
:: ─────────────────────────────────────────────────

echo Updating frontend/dsfrontend/src/api/client.js
echo Coordinator URL → http://%DEVICE2_IP%:3001
echo Logger URL      → http://%DEVICE2_IP%:4000
echo.

:: Use PowerShell to do the string replacement in client.js
powershell -Command "(Get-Content '%~dp0frontend\dsfrontend\src\api\client.js') -replace 'baseURL: \"http://localhost:3001\"', 'baseURL: \"http://%DEVICE2_IP%:3001\"' -replace 'baseURL: \"http://localhost:4000\"', 'baseURL: \"http://%DEVICE2_IP%:4000\"' | Set-Content '%~dp0frontend\dsfrontend\src\api\client.js'"

echo Done. Frontend now points to Device 2 for coordinator and logger.
echo.
echo Run this BEFORE starting the frontend on Device 1.
echo.
pause
