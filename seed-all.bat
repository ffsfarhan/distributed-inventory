@echo off
title Seed All Warehouses
color 0B

echo ================================================
echo   Seeding inventory on all 3 warehouses...
echo ================================================
echo.

echo Seeding Warehouse A (port 5001)...
curl -s -X POST http://localhost:5001/inventory/seed >nul
if %errorlevel% equ 0 (
    echo   Warehouse A seeded OK
) else (
    echo   Warehouse A FAILED - is it running?
)

echo Seeding Warehouse B (port 5002)...
curl -s -X POST http://localhost:5002/inventory/seed >nul
if %errorlevel% equ 0 (
    echo   Warehouse B seeded OK
) else (
    echo   Warehouse B FAILED - is it running?
)

echo Seeding Warehouse C (port 5003)...
curl -s -X POST http://localhost:5003/inventory/seed >nul
if %errorlevel% equ 0 (
    echo   Warehouse C seeded OK
) else (
    echo   Warehouse C FAILED - is it running?
)

echo.
echo ================================================
echo   All warehouses seeded with 8 products:
echo   PROD-001  Wireless Headphones   x100
echo   PROD-002  Mechanical Keyboard   x75
echo   PROD-003  USB-C Hub             x200
echo   PROD-004  Webcam HD             x50
echo   PROD-005  Laptop Stand          x150
echo   PROD-006  Desk Lamp LED         x80
echo   PROD-007  Mouse Pad XL          x300
echo   PROD-008  Monitor Arm           x40
echo ================================================
echo.
pause