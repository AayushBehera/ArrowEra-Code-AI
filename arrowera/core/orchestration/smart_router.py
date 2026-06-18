"""
ArrowEra Code AI - Smart Router

Intelligent request routing based on cost, latency, context size, and capabilities.
"""

from typing import Optional, Dict, Any, List
from dataclasses import dataclass, field
from .model_router import ModelRouter, ProviderType
from .base import ChatMessage, GenerationResult, ModelInfo


@dataclass
class RoutingDecision:
    """Result of smart routing decision."""
    provider: str
    model: str
    reason: str
    estimated_cost: float = 0.0
    estimated_latency_ms: float = 0.0
    confidence: float = 0.0


@dataclass
class TaskProfile:
    """Profile of a task for routing decisions."""
    task_type: str  # "coding", "reasoning", "chat", "analysis", "creative"
    priority: str  # "low", "medium", "high", "critical"
    max_budget: float = 0.0
    max_latency_ms: float = 5000.0
    requires_function_calling: bool = False
    requires_large_context: bool = False
    privacy_required: bool = False


class SmartRouter:
    """
    Smart router that automatically selects the best provider/model based on:
    - Cost optimization
    - Latency requirements
    - Context size needs
    - Capability requirements (function calling, reasoning)
    - Availability
    
    Example routing rules:
    - Coding tasks → DeepSeek Coder or Qwen Coder
    - Reasoning tasks → Claude or GPT-4
    - Fast chat → Gemini Flash or Groq
    - Privacy-sensitive → Local Ollama
    - Budget-constrained → Cheapest available model
    """

    def __init__(self, model_router: ModelRouter):
        self.model_router = model_router
        self._model_costs: Dict[str, Dict[str, float]] = {}
        self._model_latencies: Dict[str, float] = {}
        self._model_capabilities: Dict[str, Dict[str, bool]] = {}
        self._setup_default_costs()

    def _setup_default_costs(self):
        """Setup default cost estimates per 1K tokens."""
        self._model_costs = {
            "gpt-4o": {"input": 0.005, "output": 0.015},
            "gpt-4o-mini": {"input": 0.00015, "output": 0.0006},
            "gpt-4-turbo": {"input": 0.01, "output": 0.03},
            "claude-3-opus": {"input": 0.015, "output": 0.075},
            "claude-3-sonnet": {"input": 0.003, "output": 0.015},
            "claude-3-haiku": {"input": 0.00025, "output": 0.00125},
            "gemini-pro": {"input": 0.00025, "output": 0.0005},
            "gemini-flash": {"input": 0.000075, "output": 0.0003},
            "deepseek-coder": {"input": 0.00014, "output": 0.00028},
            "qwen-2.5-coder": {"input": 0.0001, "output": 0.0002},
            "llama-3-70b": {"input": 0.0008, "output": 0.0008},
            "mixtral-8x7b": {"input": 0.00024, "output": 0.00024},
        }

        # Estimated latencies in ms (will be updated with actual measurements)
        self._model_latencies = {
            "gpt-4o": 800,
            "gpt-4o-mini": 400,
            "claude-3-opus": 1200,
            "claude-3-haiku": 300,
            "gemini-flash": 200,
            "deepseek-coder": 500,
            "ollama-local": 2000,  # Depends on hardware
        }

    def register_model_info(self, model: str, info: ModelInfo):
        """Register model information for routing decisions."""
        if info.cost_per_1k_input > 0:
            self._model_costs[model] = {
                "input": info.cost_per_1k_input,
                "output": info.cost_per_1k_output,
            }

    async def route(
        self,
        messages: List[ChatMessage],
        task_profile: Optional[TaskProfile] = None,
    ) -> RoutingDecision:
        """
        Determine the best provider/model for a request.
        
        Args:
            messages: The conversation messages
            task_profile: Optional task profile with requirements
            
        Returns:
            RoutingDecision with the selected provider and model
        """
        # Get available models
        health = await self.model_router.health_check()
        available_providers = [p for p, healthy in health.items() if healthy]

        if not available_providers:
            return RoutingDecision(
                provider="none",
                model="none",
                reason="No providers available",
                confidence=0.0,
            )

        # Analyze request
        text_length = sum(len(m.content) for m in messages)
        requires_coding = any(
            "code" in m.content.lower() or "function" in m.content.lower()
            for m in messages
        )
        requires_reasoning = any(
            word in m.content.lower()
            for word in ["analyze", "reason", "think", "solve", "explain"]
        )
        is_chat = len(messages) > 3 and all(
            len(m.content) < 200 for m in messages[-3:]
        )

        # Apply routing logic
        if task_profile and task_profile.privacy_required:
            # Prefer local models
            if "ollama" in available_providers:
                return RoutingDecision(
                    provider="ollama",
                    model=self._get_local_model(),
                    reason="Privacy required - using local model",
                    confidence=0.95,
                )

        if task_profile and task_profile.max_budget > 0:
            # Find cheapest option within budget
            return self._route_by_budget(
                available_providers,
                task_profile.max_budget,
                text_length,
            )

        if task_profile and task_profile.max_latency_ms < 500:
            # Need fastest response
            return self._route_by_latency(
                available_providers,
                task_profile.max_latency_ms,
            )

        # Default routing based on task type
        if requires_coding:
            return self._route_for_coding(available_providers)
        elif requires_reasoning:
            return self._route_for_reasoning(available_providers)
        elif is_chat:
            return self._route_for_chat(available_providers)
        else:
            return self._route_default(available_providers)

    def _route_by_budget(
        self,
        available_providers: List[str],
        max_budget: float,
        text_length: int,
    ) -> RoutingDecision:
        """Route to the best model within budget."""
        estimated_tokens = text_length / 4  # Rough estimate
        best_model = None
        best_cost = float('inf')

        for model, costs in self._model_costs.items():
            estimated_cost = (
                (estimated_tokens / 1000) * (costs["input"] + costs["output"])
            )
            if estimated_cost <= max_budget and estimated_cost < best_cost:
                best_cost = estimated_cost
                best_model = model

        if best_model:
            return RoutingDecision(
                provider=self._get_provider_for_model(best_model),
                model=best_model,
                reason=f"Best value within ${max_budget:.4f} budget",
                estimated_cost=best_cost,
                confidence=0.8,
            )

        # Fallback to cheapest available
        return self._get_cheapest_model(available_providers)

    def _route_by_latency(
        self,
        available_providers: List[str],
        max_latency_ms: float,
    ) -> RoutingDecision:
        """Route to the fastest model within latency constraint."""
        candidates = []
        for model, latency in self._model_latencies.items():
            if latency <= max_latency_ms:
                candidates.append((model, latency))

        if candidates:
            # Pick fastest
            candidates.sort(key=lambda x: x[1])
            fastest = candidates[0]
            return RoutingDecision(
                provider=self._get_provider_for_model(fastest[0]),
                model=fastest[0],
                reason=f"Fastest response ({fastest[1]}ms)",
                estimated_latency_ms=fastest[1],
                confidence=0.85,
            )

        # Fallback
        return RoutingDecision(
            provider=available_providers[0],
            model="default",
            reason="No model meets latency requirement, using default",
            confidence=0.5,
        )

    def _route_for_coding(self, available_providers: List[str]) -> RoutingDecision:
        """Route coding tasks to specialized models."""
        coding_models = [
            ("deepseek-coder", "deepseek"),
            ("qwen-2.5-coder", "openrouter"),
            ("qwen2.5-coder", "ollama"),
        ]

        for model, provider in coding_models:
            if provider in available_providers:
                return RoutingDecision(
                    provider=provider,
                    model=model,
                    reason="Coding task - using code-specialized model",
                    confidence=0.9,
                )

        # Fallback to general model
        return self._route_default(available_providers)

    def _route_for_reasoning(self, available_providers: List[str]) -> RoutingDecision:
        """Route reasoning tasks to capable models."""
        reasoning_models = [
            ("claude-3-sonnet", "anthropic"),
            ("gpt-4o", "openai"),
            ("qwen-plus", "openrouter"),
        ]

        for model, provider in reasoning_models:
            if provider in available_providers:
                return RoutingDecision(
                    provider=provider,
                    model=model,
                    reason="Reasoning task - using high-capability model",
                    confidence=0.85,
                )

        return self._route_default(available_providers)

    def _route_for_chat(self, available_providers: List[str]) -> RoutingDecision:
        """Route chat to fast, cost-effective models."""
        chat_models = [
            ("gemini-flash", "google"),
            ("gpt-4o-mini", "openai"),
            ("claude-3-haiku", "anthropic"),
        ]

        for model, provider in chat_models:
            if provider in available_providers:
                return RoutingDecision(
                    provider=provider,
                    model=model,
                    reason="Chat task - using fast, efficient model",
                    confidence=0.8,
                )

        return self._route_default(available_providers)

    def _route_default(self, available_providers: List[str]) -> RoutingDecision:
        """Default routing strategy."""
        # Prefer local if available (free, private)
        if "ollama" in available_providers:
            return RoutingDecision(
                provider="ollama",
                model=self._get_local_model(),
                reason="Default - using local model for cost savings",
                confidence=0.7,
            )

        # Otherwise use first available
        return RoutingDecision(
            provider=available_providers[0],
            model="default",
            reason="Default routing",
            confidence=0.5,
        )

    def _get_cheapest_model(
        self,
        available_providers: List[str],
    ) -> RoutingDecision:
        """Get the cheapest available model."""
        cheapest = None
        min_cost = float('inf')

        for model, costs in self._model_costs.items():
            total_cost = costs["input"] + costs["output"]
            if total_cost < min_cost:
                min_cost = total_cost
                cheapest = model

        if cheapest:
            return RoutingDecision(
                provider=self._get_provider_for_model(cheapest),
                model=cheapest,
                reason="Cheapest available model",
                estimated_cost=min_cost,
                confidence=0.75,
            )

        return RoutingDecision(
            provider=available_providers[0],
            model="default",
            reason="Fallback",
            confidence=0.5,
        )

    def _get_local_model(self) -> str:
        """Get default local model name."""
        return "qwen2.5-coder:7b"

    def _get_provider_for_model(self, model: str) -> str:
        """Infer provider from model name."""
        model_lower = model.lower()
        if "claude" in model_lower:
            return "anthropic"
        elif "gpt" in model_lower:
            return "openai"
        elif "gemini" in model_lower:
            return "google"
        elif "deepseek" in model_lower:
            return "deepseek"
        elif "qwen" in model_lower:
            return "openrouter"
        elif "llama" in model_lower or "mixtral" in model_lower:
            return "openrouter"
        else:
            return "unknown"

    async def update_latency_stats(self, model: str, actual_latency_ms: float):
        """Update latency statistics based on actual measurements."""
        # Exponential moving average
        alpha = 0.3
        current = self._model_latencies.get(model, actual_latency_ms)
        self._model_latencies[model] = alpha * actual_latency_ms + (1 - alpha) * current
