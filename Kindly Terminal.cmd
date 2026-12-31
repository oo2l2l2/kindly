@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 18 or newer from https://nodejs.org/ and reopen this file.
  pause
  exit /b 1
)
node bin\kindly.js
if errorlevel 1 pause
