@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0crear-acceso-directo.ps1"
if errorlevel 1 pause
