@echo off
title SKYCAST 2066
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo Please run setup.bat first.
  pause
  exit /b 1
)
call .venv\Scripts\activate.bat
echo Starting SKYCAST 2066...
echo Open http://127.0.0.1:8000 in your browser.
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
pause
