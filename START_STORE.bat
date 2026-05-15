@echo off
echo ============================================
echo   Likitha Store - Starting...
echo ============================================
echo.

set PATH=%PATH%;C:\Program Files\nodejs;%APPDATA%\npm

:: Install dependencies if node_modules doesn't exist
if not exist "node_modules" (
    echo Installing dependencies - please wait 1-2 minutes...
    call npm install
    echo.
)

echo.
echo ============================================
echo   Store URL:  http://localhost:3000
echo   Admin URL:  http://localhost:3000/admin
echo   Admin Login: admin@likitha.com / admin123
echo ============================================
echo.
echo Keep this window open while using the store.
echo Press Ctrl+C to stop the server.
echo.

start http://localhost:3000
node server.js
pause
