@echo off
echo Testing LLM AI Coder...
echo.

set PYTHONPATH=src

echo Test 1: Import modules
python -c "from llm_ai_coder.cli.models import get_model_manager; from llm_ai_coder.core.reasoning_module import ReasoningEngine; print('✓ Modules imported successfully')"
if %errorlevel% neq 0 (
    echo ✗ Module import failed
    pause
    exit /b 1
)

echo.
echo Test 2: Initialize reasoning engine
python -c "from llm_ai_coder.core.reasoning_module import ReasoningEngine; engine = ReasoningEngine(); prompt = engine.enhance_prompt('Write a hello world function'); print('✓ Reasoning engine works'); print('Sample enhanced prompt length:', len(prompt))"
if %errorlevel% neq 0 (
    echo ✗ Reasoning engine failed
    pause
    exit /b 1
)

echo.
echo Test 3: Model manager initialization
python -c "from llm_ai_coder.cli.models import get_model_manager; manager = get_model_manager(); print('✓ Model manager initialized'); print('Device:', manager.device)"
if %errorlevel% neq 0 (
    echo ✗ Model manager failed
    pause
    exit /b 1
)

echo.
echo ========================================
echo ✓ All tests passed!
echo ========================================
echo.
echo The environment is ready. To start chatting:
echo   python -m llm_ai_coder.cli.cli chat
echo.
pause
