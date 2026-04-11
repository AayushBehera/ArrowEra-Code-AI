@echo off
echo ===================================================
echo    LLM AI Coder - Starting Web Interface
echo ===================================================

:: Ensure running from project root
cd /d "%~dp0"

:: Set PYTHONPATH to find the src module
set PYTHONPATH=%cd%\src

echo.
echo Starting Web Server...
echo Please wait for the model to load into memory.
echo Once loaded, the interface will be available at: http://localhost:8000
echo.
echo Press Ctrl+C to stop the server.
echo.

python -m uvicorn llm_ai_coder.api.api:app --host 0.0.0.0 --port 8000 --reload
