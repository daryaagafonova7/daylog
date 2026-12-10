@echo off
chcp 65001 >nul
cd /d "%~dp0"

set "NODE=D:\Programmes\Photoshopo\Photoshop\Adobe Photoshop 2026\node.exe"
set "URL=http://127.0.0.1:5173"

if not exist "%NODE%" goto no_node
if not exist "node_modules\vite\bin\vite.js" goto no_deps

echo Starting Daylog...
echo App: %URL%
echo Login: demo / demo1234
echo Close this window to stop the server.
echo.

start "" /b cmd /c "timeout /t 3 >nul & start "" %URL%"
"%NODE%" "node_modules\vite\bin\vite.js" --port 5173 --strictPort --host 127.0.0.1
pause
exit /b 0

:no_node
echo ERROR: Node.js not found at:
echo   %NODE%
echo Install Node.js LTS from https://nodejs.org and run: pnpm install ^&^& pnpm dev
pause
exit /b 1

:no_deps
echo ERROR: folder node_modules is missing.
echo Run: pnpm install
pause
exit /b 1
