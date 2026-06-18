"""
ArrowEra Code AI

Enterprise Multi-Model AI Platform

A unified AI operating platform where users can connect and switch between
dozens of AI providers through a single interface.

Features:
- Local LLMs (Ollama, llama.cpp, vLLM)
- Cloud LLMs (OpenAI, Anthropic, Google, Groq, etc.)
- Hybrid AI Workflows
- Agentic AI Systems
- Code Generation & Chat
- RAG (Retrieval-Augmented Generation)
- Tool Calling
- Multi-Agent Collaboration

Usage:
    from arrowera import ModelRouter, AgentEngine, RAGEngine
    
    router = ModelRouter()
    await router.set_provider("ollama", "qwen2.5")
    result = await router.generate(messages)
"""

__version__ = "1.0.0"
__author__ = "ArrowEra Team"

from .core import (
    ModelRouter,
    ProviderType,
    SmartRouter,
    BaseProvider,
    AgentEngine,
    MemoryManager,
    RAGEngine,
)

__all__ = [
    "ModelRouter",
    "ProviderType",
    "SmartRouter",
    "BaseProvider",
    "AgentEngine",
    "MemoryManager",
    "RAGEngine",
    "__version__",
]
