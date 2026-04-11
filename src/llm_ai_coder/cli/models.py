"""Model loading and management for the LLM CLI.

This module now delegates to the unified AICore in core/ai_core.py.
Backward compatibility is preserved -- existing code using get_model_manager()
will continue to work but routes through the unified core.
"""

import os
import logging
from typing import Optional, Generator
from pathlib import Path

logger = logging.getLogger(__name__)

# Import the unified AI core
from ..core.ai_core import get_ai_core, AICore


class ModelManager:
    """Backward-compatible wrapper around AICore.

    All methods delegate to the unified AI core while preserving
    the existing API so CLI code doesn't break.
    """

    def __init__(self):
        self.core: AICore = get_ai_core()
        # Expose config/device for compatibility with existing code
        self.config = self.core.config
        self.model = None
        self.tokenizer = None
        self.pipe = None
        self.device = self.config.get("device", "cpu")
        self.reasoning_engine = None  # No longer needed -- AICore handles reasoning

    def load_model(self, model_name: Optional[str] = None, verbose: bool = True) -> bool:
        """Load a local model (delegates to AICore)."""
        success = self.core.load_local_model(model_name, verbose)
        if success:
            # Sync internal state for backward compatibility
            self.model = self.core._pipe.model if self.core._pipe else None
            self.tokenizer = self.core._tokenizer
            self.pipe = self.core._pipe
            self.device = self.config.get("device", "cpu")
        return success

    def generate(
        self,
        prompt: str,
        max_tokens: Optional[int] = None,
        temperature: float = 0.7,
        streaming: bool = False,
        use_reasoning: bool = True,
    ) -> str:
        """Generate text (delegates to AICore)."""
        max_tokens = max_tokens or self.config.get("max_tokens", 2048)
        return self.core.generate(
            prompt=prompt,
            max_tokens=max_tokens,
            temperature=temperature,
            use_reasoning=use_reasoning
        )

    def is_loaded(self) -> bool:
        """Check if a model is loaded (delegates to AICore)."""
        return self.core.is_loaded()

    def unload(self):
        """Unload the model (delegates to AICore)."""
        self.core.unload()
        self.model = None
        self.tokenizer = None
        self.pipe = None


# Global model manager -- returns ModelManager wrapping AICore
_manager: Optional[ModelManager] = None


def get_model_manager() -> ModelManager:
    """Get or create global model manager."""
    global _manager
    if _manager is None:
        _manager = ModelManager()
    return _manager
