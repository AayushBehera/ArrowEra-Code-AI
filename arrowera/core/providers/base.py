"""
ArrowEra Code AI - Base Provider Interface

Abstract base class for all LLM providers (local and cloud).
"""

from abc import ABC, abstractmethod
from typing import Optional, Dict, Any, List, AsyncIterator
from dataclasses import dataclass, field
from datetime import datetime


@dataclass
class ModelInfo:
    """Information about a model."""
    name: str
    provider: str
    context_window: int
    max_tokens: int
    supports_streaming: bool = True
    supports_function_calling: bool = False
    cost_per_1k_input: float = 0.0
    cost_per_1k_output: float = 0.0


@dataclass
class ChatMessage:
    """A chat message in a conversation."""
    role: str  # "system", "user", "assistant", "tool"
    content: str
    name: Optional[str] = None
    tool_calls: Optional[List[Dict[str, Any]]] = None
    tool_call_id: Optional[str] = None


@dataclass
class GenerationResult:
    """Result from a generation request."""
    content: str
    model: str
    provider: str
    tokens_used: int
    finish_reason: str
    duration_ms: float
    timestamp: str = field(default_factory=lambda: datetime.now().isoformat())
    raw_response: Optional[Dict[str, Any]] = None


class BaseProvider(ABC):
    """
    Abstract base class for all LLM providers.
    
    Implementations must support:
    - Local models (Ollama, llama.cpp, vLLM)
    - Cloud models (OpenAI, Anthropic, Google, etc.)
    - OpenAI-compatible endpoints
    """

    def __init__(self, api_key: Optional[str] = None, base_url: Optional[str] = None, **kwargs):
        self.api_key = api_key
        self.base_url = base_url
        self.config = kwargs
        self._initialized = False

    @abstractmethod
    async def initialize(self) -> bool:
        """Initialize the provider connection."""
        pass

    @abstractmethod
    async def is_available(self) -> bool:
        """Check if the provider is available and healthy."""
        pass

    @abstractmethod
    async def list_models(self) -> List[ModelInfo]:
        """List available models from this provider."""
        pass

    @abstractmethod
    async def generate(
        self,
        messages: List[ChatMessage],
        model: str,
        max_tokens: int = 2048,
        temperature: float = 0.7,
        top_p: float = 0.95,
        stream: bool = False,
        tools: Optional[List[Dict[str, Any]]] = None,
        tool_choice: Optional[str] = None,
        system_prompt: Optional[str] = None,
    ) -> GenerationResult:
        """Generate a response from the model."""
        pass

    @abstractmethod
    async def generate_stream(
        self,
        messages: List[ChatMessage],
        model: str,
        max_tokens: int = 2048,
        temperature: float = 0.7,
        top_p: float = 0.95,
        tools: Optional[List[Dict[str, Any]]] = None,
    ) -> AsyncIterator[str]:
        """Stream a response from the model."""
        pass

    @abstractmethod
    def get_provider_name(self) -> str:
        """Return the provider name."""
        pass

    @abstractmethod
    def get_provider_type(self) -> str:
        """Return the provider type (local/cloud)."""
        pass

    async def close(self):
        """Close any open connections."""
        pass

    def __repr__(self) -> str:
        return f"{self.__class__.__name__}(provider={self.get_provider_name()})"
