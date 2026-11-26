@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 24 or newer, then open this launcher again.
  pause
  exit /b 1
)
if not exist dist\sw.js (
  if not exist node_modules\vite (
    call npm.cmd ci
    if errorlevel 1 goto failed
  )
  call npm.cmd run build
  if errorlevel 1 goto failed
)
node scripts/play.mjs
if errorlevel 1 goto failed
exit /b 0
:failed
echo The game could not start. See the message above.
pause
exit /b 1
