"""Production inference server and Web Application.

This FastAPI application serves the local web frontend and provides
endpoints for the LLM to generate code and reasoning logic.

Uses the unified AICore for all AI processing -- same backend as CLI.
"""

import os
import logging
import time
import uuid
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel, Field
from pathlib import Path
from typing import List, Optional

# Load environment variables from .env file
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass  # python-dotenv not installed, will use system env vars

from ..core.ai_core import get_ai_core, InputValidator
from ..core.analysis_engine import get_analysis_engine
from ..core.training_pipeline import get_dataset_builder, get_trainer
from ..core.automation_engine import get_automation_engine
from ..core.database import get_database
from ..cli.config import get_config

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Lifespan
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize AI core on startup, cleanup on shutdown."""
    logger.info("Starting inference server...")
    ai = get_ai_core()

    # Check for OpenRouter API key first (recommended - free & reliable)
    openrouter_key = os.getenv("OPENROUTER_API_KEY")
    if openrouter_key and openrouter_key != "sk-or-v1-placeholder":
        logger.info("OpenRouter API key detected, using Qwen models via OpenRouter")
        try:
            # OpenRouter uses OpenAI-compatible format
            ai.load_api_model(api_type="openai", model_name="qwen/qwen-2.5-coder-32b-instruct", api_key=openrouter_key)
            # Override base URL for OpenRouter
            ai._api_base_url = "https://openrouter.ai/api/v1"
            logger.info("OpenRouter API model loaded successfully")
        except Exception as e:
            logger.warning(f"Failed to load OpenRouter API model: {e}")

    # Check for Qwen/DashScope API key
    elif os.getenv("DASHSCOPE_API_KEY") or os.getenv("QWEN_API_KEY"):
        qwen_key = os.getenv("DASHSCOPE_API_KEY") or os.getenv("QWEN_API_KEY")
        logger.info("Qwen API key detected, using Qwen API")
        try:
            ai.load_api_model(api_type="qwen", model_name="qwen-plus", api_key=qwen_key)
            logger.info("Qwen API model loaded successfully")
        except Exception as e:
            logger.warning(f"Failed to load Qwen API model: {e}")

    # Try to load local model if no API key present
    else:
        try:
            model_name = get_config().get("model")
            ai.load_local_model(model_name, verbose=False)
        except Exception as e:
            logger.warning(f"Local model load failed (API keys may be configured instead): {e}")

    logger.info(f"Inference server ready - Mode: {ai.get_status()['mode']}, Model: {ai.get_status()['model']}")

    yield

    # Cleanup on shutdown
    ai.unload()
    logger.info("Inference server shut down.")


app = FastAPI(title="LLM AI Coder Web App", lifespan=lifespan)


# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Request / Response Models
# ---------------------------------------------------------------------------

class GenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=10000)
    max_tokens: int = Field(default=512, ge=16, le=4096)
    temperature: float = Field(default=0.3, ge=0.0, le=1.0)
    use_reasoning: bool = True


class AnalysisRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=10000)
    session_id: str = Field(default="default")


class BatchAnalysisRequest(BaseModel):
    texts: List[str] = Field(..., min_length=1)
    batch_id: Optional[str] = None


class DriftRequest(BaseModel):
    baseline: str = Field(..., min_length=1, max_length=5000)
    current: str = Field(..., min_length=1, max_length=5000)


class FingerprintRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)


class FeedbackRequest(BaseModel):
    analysis_id: int
    feedback_type: str = Field(..., pattern="^(correct|incorrect|improve)$")
    feedback_text: str = Field(default="")


class TrainingExportRequest(BaseModel):
    format: str = Field(default="json", pattern="^(json|jsonl)$")
    min_quality: float = Field(default=0.7, ge=0.0, le=1.0)


class PatternReportRequest(BaseModel):
    limit: int = Field(default=100, ge=1, le=500)


class TrainingPrepareRequest(BaseModel):
    min_quality: float = Field(default=0.7, ge=0.0, le=1.0)
    curated_only: bool = True


class AutomationRequest(BaseModel):
    goal: str = Field(..., min_length=1, max_length=5000)
    context: str = Field(default="", max_length=5000)


class ChatMessage(BaseModel):
    session_id: str = Field(default="default")
    role: str = Field(..., pattern="^(user|assistant|system)$")
    content: str = Field(..., min_length=1)


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/health")
def health_check():
    """Health check endpoint."""
    ai = get_ai_core()
    status = ai.get_status()
    return {
        "status": "ready" if status["loaded"] else "no_model",
        "model": status["model"],
        "mode": status["mode"],
    }


@app.post("/api/generate")
def generate(request: GenerateRequest):
    """Generate AI response from a prompt."""
    ai = get_ai_core()
    if not ai.is_loaded():
        raise HTTPException(
            status_code=503,
            detail="No AI model loaded. Configure API key or load a local model."
        )

    response_text = ai.generate(
        prompt=request.prompt,
        max_tokens=request.max_tokens,
        temperature=request.temperature,
        use_reasoning=request.use_reasoning
    )

    # Save to database
    try:
        db = get_database()
        db.add_message(request.session_id if hasattr(request, 'session_id') else "default", "user", request.prompt)
        db.add_message(request.session_id if hasattr(request, 'session_id') else "default", "assistant", response_text)
    except Exception as e:
        logger.warning(f"Failed to save message: {e}")

    return {"text": response_text}


# ---- Analysis Endpoints ----

@app.post("/api/analyze")
def analyze(request: AnalysisRequest):
    """Full cognitive analysis pipeline - Distortion, Emotion, CBT, Clarity."""
    analysis_engine = get_analysis_engine()
    result = analysis_engine.analyze(request.text, session_id=request.session_id)
    return result


@app.post("/api/batch-analyze")
def batch_analyze(request: BatchAnalysisRequest):
    """Batch analysis - process multiple inputs."""
    analysis_engine = get_analysis_engine()
    result = analysis_engine.analyze_batch(request.texts, request.batch_id)
    return result


@app.post("/api/pattern-report")
def pattern_report(request: PatternReportRequest):
    """Pattern analysis report from all stored data."""
    analysis_engine = get_analysis_engine()
    result = analysis_engine.generate_pattern_report(limit=request.limit)
    return result


@app.post("/api/drift-analysis")
def drift_analysis(request: DriftRequest):
    """Compare baseline to current for cognitive drift."""
    analysis_engine = get_analysis_engine()
    result = analysis_engine.analyze_drift(request.baseline, request.current)
    return result


@app.post("/api/generate-fingerprint")
def generate_fingerprint(request: FingerprintRequest):
    """Generate cognitive fingerprint profile."""
    analysis_engine = get_analysis_engine()
    result = analysis_engine.generate_fingerprint(request.text)
    return result


# ---- Chat Endpoints ----

@app.post("/api/chat")
def chat(message: ChatMessage):
    """Send a chat message and get AI response."""
    ai = get_ai_core()
    if not ai.is_loaded():
        raise HTTPException(status_code=503, detail="No AI model loaded")

    # Save user message
    try:
        db = get_database()
        db.create_session(message.session_id)
        db.add_message(message.session_id, "user", message.content)
    except Exception as e:
        logger.warning(f"Failed to save user message: {e}")

    # Generate response
    response_text = ai.generate(
        prompt=message.content,
        max_tokens=1024,
        temperature=0.7,
        use_reasoning=True
    )

    # Save AI response
    try:
        db.add_message(message.session_id, "assistant", response_text)
    except Exception as e:
        logger.warning(f"Failed to save AI response: {e}")

    return {"response": response_text, "session_id": message.session_id}


@app.get("/api/sessions")
def get_sessions(limit: int = 50):
    """Get recent chat sessions."""
    db = get_database()
    return db.get_sessions(limit=limit)


@app.get("/api/messages/{session_id}")
def get_messages(session_id: str, limit: int = 100):
    """Get messages for a session."""
    db = get_database()
    return db.get_messages(session_id, limit=limit)


# ---- Feedback Endpoints ----

@app.post("/api/feedback")
def submit_feedback(request: FeedbackRequest):
    """Submit feedback for an analysis."""
    trainer = get_trainer()
    feedback_id = trainer.add_feedback(request.analysis_id, request.feedback_type, request.feedback_text)
    return {"feedback_id": feedback_id, "status": "success"}


# ---- Training Data Endpoints ----

@app.get("/api/training/stats")
def training_stats():
    """Get training dataset statistics."""
    builder = get_dataset_builder()
    return builder.get_dataset_stats()


@app.post("/api/training/curate")
def curate_dataset(min_quality: float = 0.7):
    """Curate high-quality training data."""
    trainer = get_trainer()
    count = trainer.curate_dataset(min_quality)
    return {"curated_count": count, "status": "success"}


@app.post("/api/training/export")
def export_training_data(request: TrainingExportRequest):
    """Export training dataset."""
    trainer = get_trainer()
    output_path = trainer.export_training_data(
        request.format,
        min_quality=request.min_quality,
    )
    return {"output_path": output_path, "status": "success"}


@app.post("/api/training/prepare")
def prepare_training_data(request: TrainingPrepareRequest):
    """Prepare structured training-ready data from stored examples."""
    trainer = get_trainer()
    return trainer.prepare_training_data(
        min_quality=request.min_quality,
        curated_only=request.curated_only,
    )


@app.post("/api/training/simulate")
def simulate_training_data(request: TrainingPrepareRequest):
    """Simulate the training pipeline on the current dataset."""
    trainer = get_trainer()
    return trainer.simulate_training_pipeline(
        min_quality=request.min_quality,
        curated_only=request.curated_only,
    )


@app.get("/api/training/dataset")
def get_training_dataset(curated_only: bool = False, limit: int = 100):
    """Get training dataset."""
    db = get_database()
    return db.get_training_dataset(curated_only=curated_only, limit=limit)


# ---- System Status Endpoint ----

@app.get("/api/system-status")
def system_status():
    """Get complete system status for AI Engine Status panel."""
    ai = get_ai_core()
    db = get_database()

    ai_status = ai.get_status()
    system_stats = db.get_system_status()

    return {
        "ai_engine": {
            "model_loaded": ai_status["loaded"],
            "model_name": ai_status["model"],
            "mode": ai_status["mode"],
            "api_health": "healthy" if ai_status["loaded"] else "disconnected"
        },
        "statistics": system_stats,
        "analysis_stats": db.get_analysis_stats()
    }


@app.get("/api/status")
def ai_status():
    """Get AI engine status (legacy endpoint)."""
    ai = get_ai_core()
    return ai.get_status()


@app.post("/api/automation/plan")
def automation_plan(request: AutomationRequest):
    """Generate a structured automation workflow from a user goal."""
    automation_engine = get_automation_engine()
    return automation_engine.plan_workflow(request.goal, request.context)


# ---------------------------------------------------------------------------
# Static Files / Frontend
# ---------------------------------------------------------------------------

web_dir = Path(__file__).parent.parent.parent.parent / "web"
dist_dir = web_dir / "dist"
frontend_dir = dist_dir if dist_dir.exists() else web_dir

if web_dir.exists() and (web_dir / "src").exists():
    app.mount("/src", StaticFiles(directory=str(web_dir / "src")), name="web-src")

if dist_dir.exists() and (dist_dir / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(dist_dir / "assets")), name="web-assets")


@app.get("/")
def serve_frontend():
    """Serve the web frontend index."""
    index_file = frontend_dir / "index.html" if frontend_dir.exists() else None
    if index_file and index_file.exists():
        return FileResponse(index_file)
    return JSONResponse({"message": "Web frontend not found. Place files in web/ directory."})


@app.get("/{full_path:path}")
def serve_frontend_routes(full_path: str):
    """Serve the SPA index for known client routes."""
    frontend_routes = {
        "chat",
        "batch",
        "patterns",
        "drift",
        "fingerprint",
        "training",
        "automation",
    }
    if full_path in frontend_routes:
        index_file = frontend_dir / "index.html"
        if index_file.exists():
            return FileResponse(index_file)
    raise HTTPException(status_code=404, detail="Not found")
