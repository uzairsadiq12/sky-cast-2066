@echo off
title SKYCAST 2066 - Setup
cd /d "%~dp0"
echo ==========================================
echo       SKYCAST 2066 - PROJECT SETUP
echo ==========================================
where py >nul 2>nul
if %errorlevel%==0 (
  py -3.11 --version
  if errorlevel 1 goto no_python
  py -3.11 -m venv .venv
) else (
  python --version
  python -m venv .venv
)
if not exist ".venv\Scripts\python.exe" goto no_python
call .venv\Scripts\activate.bat
python -m pip install --upgrade pip
pip install -r requirements.txt
if not exist ".env" copy .env.example .env
echo.
echo Setup complete. Now double-click run.bat
pause
exit /b 0
:no_python
echo Python 3.11 was not found. Install Python 3.11 and enable "Add Python to PATH".
pause
exit /b 1
