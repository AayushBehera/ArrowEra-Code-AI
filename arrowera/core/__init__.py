"""
ArrowEra Code AI - Core Module

Unified AI operating platform for local and cloud LLMs,
agentic workflows, RAG, and multi-model orchestration.
"""

from .orchestration.model_router import ModelRouter, ProviderType
from .orchestration.smart_router import SmartRouter
from .providers.base import BaseProvider
from .agents.agent_engine import AgentEngine
from .memory.memory_manager import MemoryManager
from .rag.rag_engine import RAGEngine

__version__ = "1.0.0"
__all__ = [
    "ModelRouter",
    "ProviderType",
    "SmartRouter",
    "BaseProvider",
    "AgentEngine",
    "MemoryManager",
    "RAGEngine",
]
