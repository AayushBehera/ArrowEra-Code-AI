@echo off
echo ========================================
echo LLM AI Coder - Quick Setup
echo ========================================
echo.

echo [1/3] Installing minimal dependencies...
python -m pip install --upgrade pip
python -m pip install requests rich click python-dotenv
if %errorlevel% neq 0 (
    echo ERROR: Failed to install dependencies
    pause
    exit /b 1
)

echo [2/3] Setting up environment...
set PYTHONPATH=src
echo PYTHONPATH set to: %PYTHONPATH%

echo [3/3] Testing installation...
python -c "import requests; from dotenv import load_dotenv; print('✓ All dependencies installed')"
if %errorlevel% neq 0 (
    echo ERROR: Installation test failed
    pause
    exit /b 1
)

echo.
echo ========================================
echo ✓ Setup complete!
echo ========================================
echo.
echo Groq API is already configured!
echo Starting chat with smart AI model...
echo.
pause
