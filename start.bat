@echo off
title ApexTerm Launcher
cd /d "%~dp0"
set PORT=5173

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js was not found. Install it from https://nodejs.org and run this again.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Installing dependencies, first run only...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

netstat -ano | findstr /R /C:":%PORT% .*LISTENING" >nul
if not errorlevel 1 (
  echo ApexTerm is already running on port %PORT%.
  if /i not "%~1"=="nobrowser" start "" http://localhost:%PORT%
  exit /b 0
)

echo Starting ApexTerm dev server...
start "ApexTerm Dev Server" /min cmd /c "npm run dev -- --port %PORT% --strictPort"

set /a tries=0
:wait
netstat -ano | findstr /R /C:":%PORT% .*LISTENING" >nul
if not errorlevel 1 goto ready
set /a tries+=1
if %tries% geq 40 goto timeout
ping -n 2 127.0.0.1 >nul
goto wait

:timeout
echo [ERROR] Server did not start within 40 seconds.
echo Open the "ApexTerm Dev Server" window in the taskbar to see the error.
pause
exit /b 1

:ready
echo ApexTerm is running at http://localhost:%PORT%
if /i not "%~1"=="nobrowser" start "" http://localhost:%PORT%
echo Run stop.bat to shut it down.
timeout /t 3 >nul
exit /b 0
