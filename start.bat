@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Installing the LTS version, please wait...
  winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
  echo.
  echo Done. Please CLOSE this window and double-click start.bat again.
  pause
  exit /b
)
echo Starting "Team-e Man" ... keep this window open.
node server.js
pause
