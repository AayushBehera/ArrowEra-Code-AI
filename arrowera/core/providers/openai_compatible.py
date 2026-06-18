"""
ArrowEra Code AI - OpenAI Compatible Provider

Provider for OpenAI, OpenRouter, and any OpenAI-compatible API.
"""

import asyncio
import time
from typing import Optional, Dict, Any, List, AsyncIterator
from .base import BaseProvider, ModelInfo, ChatMessage, GenerationResult


class OpenAICompatibleProvider(BaseProvider):
    """OpenAI-compatible provider (OpenAI, OpenRouter, local endpoints)."""

    def __init__(
        self,
        api_key: str,
        base_url: str = "https://api.openai.com/v1",
        provider_name: str = "openai",
        **kwargs
    ):
        super().__init__(api_key, base_url, **kwargs)
        self.provider_name = provider_name
        self._client = None

    async def initialize(self) -> bool:
        """Initialize the OpenAI client."""
        try:
            # Lazy import to avoid dependency if not used
            from openai import AsyncOpenAI
            self._client = AsyncOpenAI(
                api_key=self.api_key,
                base_url=self.base_url
            )
            self._initialized = True
            return True
        except ImportError:
            # Fallback to HTTP requests
            self._initialized = True
            return True
        except Exception:
            return False

    async def is_available(self) -> bool:
        """Check if the API is available."""
        if not self._initialized:
            return False
        try:
            if self._client:
                await self._client.models.list()
                return True
            return True  # Can't test without client, assume available
        except Exception:
            return False

    async def list_models(self) -> List[ModelInfo]:
        """List available models."""
        if not self._client:
            return []

        models = []
        try:
            response = await self._client.models.list()
            for model in response.data:
                models.append(ModelInfo(
                    name=model.id,
                    provider=self.provider_name,
                    context_window=4096,  # Default, varies by model
                    max_tokens=2048,
                    supports_streaming=True,
                    supports_function_calling=True,
                ))
        except Exception:
            pass
        return models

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
        """Generate a response."""
        start_time = time.time()

        # Convert messages
        openai_messages = []
        if system_prompt:
            openai_messages.append({"role": "system", "content": system_prompt})
        for msg in messages:
            openai_messages.append({
                "role": msg.role,
                "content": msg.content,
            })

        kwargs = {
            "model": model,
            "messages": openai_messages,
            "max_tokens": max_tokens,
            "temperature": temperature,
            "top_p": top_p,
            "stream": False,
        }

        if tools:
            kwargs["tools"] = tools
        if tool_choice:
            kwargs["tool_choice"] = tool_choice

        try:
            if self._client:
                response = await self._client.chat.completions.create(**kwargs)
            else:
                # Fallback to HTTP requests
                response = await self._generate_http(openai_messages, model, kwargs)

            total_duration = (time.time() - start_time) * 1000

            choice = response.choices[0]
            return GenerationResult(
                content=choice.message.content or "",
                model=model,
                provider=self.provider_name,
                tokens_used=response.usage.total_tokens if response.usage else 0,
                finish_reason=choice.finish_reason or "stop",
                duration_ms=total_duration,
                raw_response=response.model_dump() if hasattr(response, 'model_dump') else dict(response),
            )
        except Exception as e:
            raise RuntimeError(f"{self.provider_name} generation failed: {e}")

    async def _generate_http(self, messages, model, kwargs):
        """Fallback HTTP request generation."""
        import aiohttp
        import json

        url = f"{self.base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        # Add OpenRouter headers if applicable
        if "openrouter" in self.base_url.lower():
            headers["HTTP-Referer"] = "https://arrowera.ai"
            headers["X-Title"] = "ArrowEra Code AI"

        async with aiohttp.ClientSession() as session:
            async with session.post(url, headers=headers, json=kwargs) as resp:
                if resp.status != 200:
                    raise RuntimeError(f"API error: {resp.status}")
                data = await resp.json()
                # Convert to compatible format
                class MockResponse:
                    def __init__(self, data):
                        self.choices = [
                            type('Choice', (), {
                                'message': type('Message', (), {'content': c['message']['content']})(),
                                'finish_reason': c.get('finish_reason', 'stop')
                            })()
                            for c in data.get('choices', [])
                        ]
                        usage = data.get('usage', {})
                        self.usage = type('Usage', (), {
                            'total_tokens': usage.get('total_tokens', 0)
                        })()
                return MockResponse(data)

    async def generate_stream(
        self,
        messages: List[ChatMessage],
        model: str,
        max_tokens: int = 2048,
        temperature: float = 0.7,
        top_p: float = 0.95,
        tools: Optional[List[Dict[str, Any]]] = None,
    ) -> AsyncIterator[str]:
        """Stream a response."""
        openai_messages = [{"role": msg.role, "content": msg.content} for msg in messages]

        kwargs = {
            "model": model,
            "messages": openai_messages,
            "max_tokens": max_tokens,
            "temperature": temperature,
            "top_p": top_p,
            "stream": True,
        }

        if tools:
            kwargs["tools"] = tools

        if self._client:
            stream = await self._client.chat.completions.create(**kwargs)
            async for chunk in stream:
                if chunk.choices and chunk.choices[0].delta.content:
                    yield chunk.choices[0].delta.content
        else:
            # Fallback streaming
            async for chunk in self._stream_http(openai_messages, model, kwargs):
                yield chunk

    async def _stream_http(self, messages, model, kwargs):
        """Fallback HTTP streaming."""
        import aiohttp
        import json

        url = f"{self.base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        if "openrouter" in self.base_url.lower():
            headers["HTTP-Referer"] = "https://arrowera.ai"
            headers["X-Title"] = "ArrowEra Code AI"

        async with aiohttp.ClientSession() as session:
            async with session.post(url, headers=headers, json=kwargs) as resp:
                async for line in resp.content:
                    line = line.decode().strip()
                    if line.startswith("data: "):
                        data_str = line[6:]
                        if data_str == "[DONE]":
                            break
                        try:
                            data = json.loads(data_str)
                            if data.get("choices") and data["choices"][0].get("delta", {}).get("content"):
                                yield data["choices"][0]["delta"]["content"]
                        except json.JSONDecodeError:
                            continue

    def get_provider_name(self) -> str:
        return self.provider_name

    def get_provider_type(self) -> str:
        return "cloud" if "localhost" not in self.base_url else "local"

    async def close(self):
        """Close the client."""
        if self._client and hasattr(self._client, 'close'):
            await self._client.close()
        self._initialized = False
