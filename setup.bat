@echo off
REM Quick setup script for LLM AI Coder CLI
REM Run this once to install dependencies

echo.
echo ============================================
echo   LLM AI Coder - Setup
echo ============================================
echo.

echo Installing dependencies...
pip install click rich transformers sentence-transformers -q

echo.
echo ============================================
echo   Installation Complete!
echo ============================================
echo.
echo Quick start:
echo   python llm.py chat                    (Start interactive chat)
echo   python llm.py generate "prompt"      (Generate text)
echo   python llm.py reason "problem"       (Solve with reasoning)
echo   python llm.py --help                (Show all commands)
echo.
echo For GPU support:
echo   pip uninstall torch -y
echo   pip install torch --index-url https://download.pytorch.org/whl/cu121
echo.
echo Documentation: docs\CLI_GUIDE.md
echo.
pause
