@echo off
title LLM AI Coder - Smart AI
color 0A

echo.
echo  ╔═══════════════════════════════════════╗
echo  ║   LLM AI Coder - Smart AI (70B)   ║
echo  ╚═══════════════════════════════════════╝
echo.

REM Set Python path
set PYTHONPATH=src

REM Check if dependencies are installed
python -c "import requests" 2>nul
if %errorlevel% neq 0 (
    echo [!] Installing dependencies...
    python -m pip install --upgrade pip
    python -m pip install requests rich click python-dotenv
    if %errorlevel% neq 0 (
        echo [X] Installation failed
        pause
        exit /b 1
    )
    echo [✓] Dependencies installed!
    echo.
)

echo ✅ Groq API Configured (70B Model)
echo 🚀 Starting Smart AI Chat...
echo.
echo ═══════════════════════════════════════
echo.

python -m llm_ai_coder.cli.cli chat

if %errorlevel% neq 0 (
    echo.
    echo [X] Error occurred
    pause
)
