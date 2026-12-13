@echo off
chcp 65001 >nul
cd /d "%~dp0"

set "URL=http://127.0.0.1:5173"

where node >nul 2>nul
if errorlevel 1 goto no_node
if not exist "node_modules\vite\bin\vite.js" goto no_deps

echo Starting Daylog...
echo App: %URL%
echo Close this window to stop the server.
echo.

start "" /b cmd /c "timeout /t 3 >nul & start "" %URL%"
node "node_modules\vite\bin\vite.js" --port 5173 --strictPort --host 127.0.0.1
pause
exit /b 0

:no_node
echo ERROR: Node.js not found in PATH.
echo Install Node.js LTS from https://nodejs.org and run: pnpm install
pause
exit /b 1

:no_deps
echo ERROR: folder node_modules is missing.
echo Run: pnpm install
pause
exit /b 1
