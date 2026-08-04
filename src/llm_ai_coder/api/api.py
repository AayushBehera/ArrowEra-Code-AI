"""API entrypoint.

Originally a 400‑line FastAPI server. This minimal stub just imports the
core inference server app so that `uvicorn` can pick it up.
"""

from llm_ai_coder.core.inference_server import app

# When run directly, start uvicorn if available.
if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
