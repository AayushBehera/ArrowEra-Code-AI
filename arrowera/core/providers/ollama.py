"""
ArrowEra Code AI - Ollama Provider

Local model provider using Ollama API.
Supports model discovery, pulling, removing, and listing.
"""

import asyncio
import aiohttp
from typing import Optional, Dict, Any, List, AsyncIterator
from .base import BaseProvider, ModelInfo, ChatMessage, GenerationResult


class OllamaProvider(BaseProvider):
    """Ollama local model provider."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        base_url: str = "http://localhost:11434",
        **kwargs
    ):
        super().__init__(api_key, base_url, **kwargs)
        self._session: Optional[aiohttp.ClientSession] = None

    async def initialize(self) -> bool:
        """Initialize the Ollama connection."""
        try:
            self._session = aiohttp.ClientSession()
            # Test connection
            async with self._session.get(f"{self.base_url}/api/tags", timeout=5) as resp:
                if resp.status == 200:
                    self._initialized = True
                    return True
        except Exception:
            pass
        return False

    async def is_available(self) -> bool:
        """Check if Ollama is available."""
        if not self._session:
            return False
        try:
            async with self._session.get(f"{self.base_url}/api/tags", timeout=5) as resp:
                return resp.status == 200
        except Exception:
            return False

    async def list_models(self) -> List[ModelInfo]:
        """List all available Ollama models."""
        if not self._initialized:
            await self.initialize()

        models = []
        try:
            async with self._session.get(f"{self.base_url}/api/tags") as resp:
                if resp.status == 200:
                    data = await resp.json()
                    for model_data in data.get("models", []):
                        models.append(ModelInfo(
                            name=model_data.get("name", "unknown"),
                            provider="ollama",
                            context_window=4096,  # Default, can vary
                            max_tokens=2048,
                            supports_streaming=True,
                            supports_function_calling=False,
                        ))
        except Exception:
            pass
        return models

    async def pull_model(self, model_name: str) -> bool:
        """Pull a model from Ollama registry."""
        if not self._session:
            return False

        try:
            async with self._session.post(
                f"{self.base_url}/api/pull",
                json={"name": model_name, "stream": False}
            ) as resp:
                return resp.status == 200
        except Exception:
            return False

    async def remove_model(self, model_name: str) -> bool:
        """Remove a model from Ollama."""
        if not self._session:
            return False

        try:
            async with self._session.delete(
                f"{self.base_url}/api/delete",
                json={"name": model_name}
            ) as resp:
                return resp.status == 200
        except Exception:
            return False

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
        """Generate a response using Ollama."""
        import time
        start_time = time.time()

        if not self._session:
            raise RuntimeError("Ollama provider not initialized")

        # Convert messages to Ollama format
        ollama_messages = []
        for msg in messages:
            ollama_messages.append({
                "role": msg.role,
                "content": msg.content,
            })

        payload = {
            "model": model,
            "messages": ollama_messages,
            "stream": False,
            "options": {
                "num_predict": max_tokens,
                "temperature": temperature,
                "top_p": top_p,
            }
        }

        try:
            async with self._session.post(
                f"{self.base_url}/api/chat",
                json=payload,
                timeout=aiohttp.ClientTimeout(total=120)
            ) as resp:
                if resp.status != 200:
                    raise RuntimeError(f"Ollama API error: {resp.status}")

                data = await resp.json()
                content = data.get("message", {}).get("content", "")
                total_duration = (time.time() - start_time) * 1000

                return GenerationResult(
                    content=content,
                    model=model,
                    provider="ollama",
                    tokens_used=data.get("eval_count", 0),
                    finish_reason=data.get("done_reason", "stop"),
                    duration_ms=total_duration,
                    raw_response=data,
                )
        except Exception as e:
            raise RuntimeError(f"Ollama generation failed: {e}")

    async def generate_stream(
        self,
        messages: List[ChatMessage],
        model: str,
        max_tokens: int = 2048,
        temperature: float = 0.7,
        top_p: float = 0.95,
        tools: Optional[List[Dict[str, Any]]] = None,
    ) -> AsyncIterator[str]:
        """Stream a response from Ollama."""
        if not self._session:
            raise RuntimeError("Ollama provider not initialized")

        ollama_messages = [
            {"role": msg.role, "content": msg.content} for msg in messages
        ]

        payload = {
            "model": model,
            "messages": ollama_messages,
            "stream": True,
            "options": {
                "num_predict": max_tokens,
                "temperature": temperature,
                "top_p": top_p,
            }
        }

        try:
            async with self._session.post(
                f"{self.base_url}/api/chat",
                json=payload,
                timeout=aiohttp.ClientTimeout(total=300)
            ) as resp:
                if resp.status != 200:
                    raise RuntimeError(f"Ollama API error: {resp.status}")

                async for line in resp.content:
                    if line.strip():
                        import json
                        try:
                            data = json.loads(line.decode())
                            content = data.get("message", {}).get("content", "")
                            if content:
                                yield content
                        except json.JSONDecodeError:
                            continue
        except Exception as e:
            raise RuntimeError(f"Ollama streaming failed: {e}")

    def get_provider_name(self) -> str:
        return "Ollama"

    def get_provider_type(self) -> str:
        return "local"

    async def close(self):
        """Close the HTTP session."""
        if self._session:
            await self._session.close()
            self._session = None
        self._initialized = False
