"""
ArrowEra Code AI - Model Router

Handles dynamic provider switching and model orchestration.
"""

from enum import Enum
from typing import Optional, Dict, Any, List, Type
from .base import BaseProvider, ModelInfo, ChatMessage, GenerationResult


class ProviderType(str, Enum):
    """Supported provider types."""
    OLLAMA = "ollama"
    OPENAI = "openai"
    ANTHROPIC = "anthropic"
    GOOGLE = "google"
    GROQ = "groq"
    OPENROUTER = "openrouter"
    DEEPSEEK = "deepseek"
    MISTRAL = "mistral"
    TOGETHER = "together"
    FIREWORKS = "fireworks"
    COHERE = "cohere"
    AZURE = "azure"
    AWS_BEDROCK = "aws_bedrock"
    LOCAL_OPENAI_COMPATIBLE = "local_openai_compatible"
    LLAMA_CPP = "llama_cpp"
    VLLM = "vllm"


class ModelRouter:
    """
    Dynamic model router for switching between providers.
    
    Example usage:
        router = ModelRouter()
        await router.set_provider("ollama", model="qwen2.5")
        result = await router.generate(messages)
        
        # Switch provider without changing application logic
        await router.set_provider("openai", model="gpt-4o")
        result = await router.generate(messages)
    """

    def __init__(self):
        self._providers: Dict[ProviderType, BaseProvider] = {}
        self._current_provider: Optional[ProviderType] = None
        self._current_model: Optional[str] = None
        self._provider_classes: Dict[ProviderType, Type[BaseProvider]] = {}
        self._register_builtin_providers()

    def _register_builtin_providers(self):
        """Register built-in provider classes."""
        try:
            from .ollama import OllamaProvider
            self._provider_classes[ProviderType.OLLAMA] = OllamaProvider
        except ImportError:
            pass

        try:
            from .openai_compatible import OpenAICompatibleProvider
            self._provider_classes[ProviderType.OPENAI] = OpenAICompatibleProvider
            self._provider_classes[ProviderType.OPENROUTER] = OpenAICompatibleProvider
            self._provider_classes[ProviderType.DEEPSEEK] = OpenAICompatibleProvider
            self._provider_classes[ProviderType.GROQ] = OpenAICompatibleProvider
            self._provider_classes[ProviderType.TOGETHER] = OpenAICompatibleProvider
            self._provider_classes[ProviderType.FIREWORKS] = OpenAICompatibleProvider
            self._provider_classes[ProviderType.MISTRAL] = OpenAICompatibleProvider
            self._provider_classes[ProviderType.LOCAL_OPENAI_COMPATIBLE] = OpenAICompatibleProvider
        except ImportError:
            pass

    async def register_provider(
        self,
        provider_type: ProviderType,
        provider_class: Type[BaseProvider],
        api_key: Optional[str] = None,
        base_url: Optional[str] = None,
        **kwargs
    ) -> bool:
        """Register a new provider instance."""
        try:
            provider = provider_class(api_key=api_key, base_url=base_url, **kwargs)
            if await provider.initialize():
                self._providers[provider_type] = provider
                return True
        except Exception as e:
            print(f"Failed to register provider {provider_type}: {e}")
        return False

    async def set_provider(
        self,
        provider: str,
        model: str,
        api_key: Optional[str] = None,
        base_url: Optional[str] = None,
        **kwargs
    ) -> bool:
        """Set the current provider and model."""
        try:
            provider_type = ProviderType(provider.lower())
        except ValueError:
            # Try to match by name
            for pt in ProviderType:
                if pt.value in provider.lower():
                    provider_type = pt
                    break
            else:
                print(f"Unknown provider: {provider}")
                return False

        # Check if provider is already registered
        if provider_type not in self._providers:
            provider_class = self._provider_classes.get(provider_type)
            if not provider_class:
                print(f"No provider class registered for {provider_type}")
                return False

            await self.register_provider(
                provider_type,
                provider_class,
                api_key=api_key,
                base_url=base_url,
                **kwargs
            )

        if provider_type not in self._providers:
            return False

        self._current_provider = provider_type
        self._current_model = model
        return True

    def get_current_provider(self) -> Optional[ProviderType]:
        """Get the current provider type."""
        return self._current_provider

    def get_current_model(self) -> Optional[str]:
        """Get the current model name."""
        return self._current_model

    async def generate(
        self,
        messages: List[ChatMessage],
        max_tokens: int = 2048,
        temperature: float = 0.7,
        top_p: float = 0.95,
        stream: bool = False,
        tools: Optional[List[Dict[str, Any]]] = None,
        tool_choice: Optional[str] = None,
        system_prompt: Optional[str] = None,
    ) -> GenerationResult:
        """Generate using the current provider and model."""
        if not self._current_provider:
            raise RuntimeError("No provider selected. Call set_provider() first.")

        if self._current_provider not in self._providers:
            raise RuntimeError(f"Provider {self._current_provider} not initialized.")

        provider = self._providers[self._current_provider]
        return await provider.generate(
            messages=messages,
            model=self._current_model,
            max_tokens=max_tokens,
            temperature=temperature,
            top_p=top_p,
            stream=stream,
            tools=tools,
            tool_choice=tool_choice,
            system_prompt=system_prompt,
        )

    async def generate_stream(
        self,
        messages: List[ChatMessage],
        max_tokens: int = 2048,
        temperature: float = 0.7,
        top_p: float = 0.95,
        tools: Optional[List[Dict[str, Any]]] = None,
    ):
        """Stream generation using the current provider."""
        if not self._current_provider:
            raise RuntimeError("No provider selected.")

        provider = self._providers[self._current_provider]
        async for chunk in provider.generate_stream(
            messages=messages,
            model=self._current_model,
            max_tokens=max_tokens,
            temperature=temperature,
            top_p=top_p,
            tools=tools,
        ):
            yield chunk

    async def list_models(self, provider: Optional[ProviderType] = None) -> List[ModelInfo]:
        """List available models for a provider."""
        if provider is None:
            provider = self._current_provider

        if not provider or provider not in self._providers:
            return []

        return await self._providers[provider].list_models()

    async def switch_model(self, model: str) -> bool:
        """Switch to a different model with the current provider."""
        if not self._current_provider:
            return False
        self._current_model = model
        return True

    async def health_check(self) -> Dict[str, bool]:
        """Check health of all registered providers."""
        results = {}
        for provider_type, provider in self._providers.items():
            results[provider_type.value] = await provider.is_available()
        return results

    async def close(self):
        """Close all provider connections."""
        for provider in self._providers.values():
            await provider.close()
        self._providers.clear()
        self._current_provider = None
        self._current_model = None
