@echo off
rem Double-click to save an encrypted backup of the database to your user folder (KratosVaultBackups).
cd /d "%~dp0"
call npm run backup
echo.
pause
