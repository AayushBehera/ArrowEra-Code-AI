"""
ArrowEra Code AI - API Server

FastAPI-based REST API for the ArrowEra platform.
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    
    app = FastAPI(
        title="ArrowEra Code AI",
        description="Multi-Model AI Platform API",
        version="1.0.0",
    )
    
    # CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    # Register routes
    register_routes(app)
    
    return app


# Request/Response Models

class ChatRequest(BaseModel):
    messages: List[Dict[str, str]]
    model: Optional[str] = None
    provider: Optional[str] = None
    max_tokens: int = 2048
    temperature: float = 0.7
    stream: bool = False


class ChatResponse(BaseModel):
    content: str
    model: str
    provider: str
    tokens_used: int


class ModelInfo(BaseModel):
    name: str
    provider: str
    context_window: int


class AgentRunRequest(BaseModel):
    agent_id: str
    task: str
    max_iterations: int = 10


class RAGSearchRequest(BaseModel):
    query: str
    top_k: int = 5
    search_type: str = "hybrid"


class RAGIngestRequest(BaseModel):
    text: Optional[str] = None
    file_path: Optional[str] = None
    source: Optional[str] = None


def register_routes(app: FastAPI):
    """Register all API routes."""
    
    @app.get("/")
    async def root():
        return {
            "name": "ArrowEra Code AI",
            "version": "1.0.0",
            "status": "running",
        }
    
    @app.get("/health")
    async def health_check():
        return {"status": "healthy"}
    
    @app.post("/chat", response_model=ChatResponse)
    async def chat(request: ChatRequest):
        """Send a chat message and get AI response."""
        from arrowera.core.orchestration import ModelRouter
        from arrowera.core.providers.base import ChatMessage
        
        router = ModelRouter()
        
        if request.provider:
            await router.set_provider(request.provider, request.model or "default")
        
        messages = [ChatMessage(role=m["role"], content=m["content"]) for m in request.messages]
        
        try:
            result = await router.generate(
                messages=messages,
                max_tokens=request.max_tokens,
                temperature=request.temperature,
            )
            
            return ChatResponse(
                content=result.content,
                model=result.model,
                provider=result.provider,
                tokens_used=result.tokens_used,
            )
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
    
    @app.get("/models")
    async def list_models(provider: Optional[str] = None):
        """List available models."""
        from arrowera.core.orchestration import ModelRouter
        
        router = ModelRouter()
        
        if provider:
            await router.set_provider(provider, "default")
        
        models = await router.list_models()
        return [
            {
                "name": m.name,
                "provider": m.provider,
                "context_window": m.context_window,
            }
            for m in models
        ]
    
    @app.get("/providers")
    async def list_providers():
        """List configured providers."""
        from arrowera.core.orchestration import ModelRouter
        
        router = ModelRouter()
        health = await router.health_check()
        
        return [
            {"name": k, "available": v}
            for k, v in health.items()
        ]
    
    @app.post("/agents/run")
    async def run_agent(request: AgentRunRequest):
        """Run an AI agent task."""
        from arrowera.core.agents import AgentEngine
        from arrowera.core.orchestration import ModelRouter
        from arrowera.core.memory import MemoryManager
        
        router = ModelRouter()
        memory = MemoryManager()
        engine = AgentEngine(model_router=router, memory_manager=memory)
        
        engine.create_agent(request.agent_id, "general")
        result = await engine.run_agent(request.agent_id, request.task, request.max_iterations)
        
        return result
    
    @app.get("/agents")
    async def list_agents():
        """List all agents."""
        from arrowera.core.agents import AgentEngine
        
        engine = AgentEngine()
        agents = engine.list_agents()
        
        return [
            {
                "agent_id": a.agent_id,
                "status": a.status.value,
                "current_task": a.current_task,
            }
            for a in agents
        ]
    
    @app.post("/rag/search")
    async def rag_search(request: RAGSearchRequest):
        """Search RAG knowledge base."""
        from arrowera.core.rag import RAGEngine
        
        engine = RAGEngine()
        results = await engine.search(
            request.query,
            request.top_k,
            request.search_type,
        )
        
        return [
            {
                "id": r.document.id,
                "content": r.document.content,
                "score": r.score,
                "rank": r.rank,
                "metadata": r.document.metadata,
            }
            for r in results
        ]
    
    @app.post("/rag/ingest")
    async def rag_ingest(request: RAGIngestRequest):
        """Ingest documents into RAG."""
        from arrowera.core.rag import RAGEngine
        
        engine = RAGEngine()
        
        if request.text:
            doc_ids = await engine.ingest_text(request.text, source=request.source or "text")
        elif request.file_path:
            doc_ids = await engine.ingest_file(request.file_path, source=request.source)
        else:
            raise HTTPException(status_code=400, detail="Either text or file_path required")
        
        return {"ingested": len(doc_ids), "document_ids": doc_ids}
    
    @app.get("/rag/status")
    async def rag_status():
        """Get RAG system status."""
        from arrowera.core.rag import RAGEngine
        
        engine = RAGEngine()
        return engine.get_statistics()
    
    @app.get("/memory/summary")
    async def memory_summary():
        """Get memory system summary."""
        from arrowera.core.memory import MemoryManager
        
        manager = MemoryManager()
        return manager.get_summary()
    
    @app.get("/system/status")
    async def system_status():
        """Get complete system status."""
        from arrowera.core.orchestration import ModelRouter
        from arrowera.core.memory import MemoryManager
        from arrowera.core.rag import RAGEngine
        from arrowera.core.agents import AgentEngine
        
        router = ModelRouter()
        memory = MemoryManager()
        rag = RAGEngine()
        agents = AgentEngine()
        
        health = await router.health_check()
        
        return {
            "providers": health,
            "memory": memory.get_summary(),
            "rag": rag.get_statistics(),
            "agents": len(agents.list_agents()),
        }


# Main entry point

app = create_app()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
