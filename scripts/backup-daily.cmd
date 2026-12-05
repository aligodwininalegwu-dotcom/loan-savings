@echo off
rem Run by the Windows scheduled task "Kratos Vault daily backup". No pause, so it closes by itself.
title Kratos Vault backup - closes by itself
cd /d "%~dp0.."
call "%ProgramFiles%\nodejs\npm.cmd" run backup
exit /b %errorlevel%
