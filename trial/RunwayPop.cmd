@echo off
setlocal
cd /d "%~dp0"
if not exist "scripts\try-runway.mjs" cd ..
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" 2>nul
if errorlevel 1 (
  echo Install Node.js 24 LTS or later from https://nodejs.org/ then run this file again.
  pause
  exit /b 1
)
node scripts\try-runway.mjs --open
if errorlevel 1 pause
