@echo off
title TickPane Stop
set PORT=5173
set FOUND=0

for /f "tokens=5" %%p in ('netstat -ano ^| findstr /R /C:":%PORT% .*LISTENING"') do (
  set FOUND=1
  taskkill /PID %%p /T /F >nul 2>nul
)

taskkill /FI "WINDOWTITLE eq TickPane Dev Server*" /T /F >nul 2>nul

if "%FOUND%"=="1" (
  echo TickPane stopped.
) else (
  echo TickPane was not running.
)
timeout /t 2 >nul
exit /b 0
