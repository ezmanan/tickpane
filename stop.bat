@echo off
title ApexTerm Stop
set PORT=5173
set FOUND=0

for /f "tokens=5" %%p in ('netstat -ano ^| findstr /R /C:":%PORT% .*LISTENING"') do (
  set FOUND=1
  taskkill /PID %%p /T /F >nul 2>nul
)

taskkill /FI "WINDOWTITLE eq ApexTerm Dev Server*" /T /F >nul 2>nul

if "%FOUND%"=="1" (
  echo ApexTerm stopped.
) else (
  echo ApexTerm was not running.
)
timeout /t 2 >nul
exit /b 0
