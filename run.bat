@echo off
REM Run the LLM AI Coder API server with the local source tree on PYTHONPATH
set PYTHONPATH=%~dp0src
python -m llm_ai_coder.api.api
