@echo off
title Sialkot Football Academy - Server

echo ============================================
echo   Sialkot Football Academy Management System
echo   LAN Address: http://10.10.100.35:8000
echo ============================================
echo.

cd /d "%~dp0backend"

REM Open firewall port (requires admin - skip if already open)
netsh advfirewall firewall add rule name="Sialkot FA Django 8000" dir=in action=allow protocol=TCP localport=8000 >nul 2>&1

echo Starting Django server on 0.0.0.0:8000 ...
echo.
echo Access from this PC:     http://localhost:8000
echo Access from network:     http://10.10.100.35:8000
echo.
echo Press Ctrl+C to stop.
echo.

call venv\Scripts\activate.bat
python manage.py runserver 0.0.0.0:8000
