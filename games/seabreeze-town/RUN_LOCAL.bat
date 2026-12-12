@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  start "Seabreeze Town" http://localhost:8000
  py -m http.server 8000
  goto :eof
)
where python >nul 2>nul
if %errorlevel%==0 (
  start "Seabreeze Town" http://localhost:8000
  python -m http.server 8000
  goto :eof
)
echo Python 3 was not found. Run this project with: python -m http.server 8000
pause
