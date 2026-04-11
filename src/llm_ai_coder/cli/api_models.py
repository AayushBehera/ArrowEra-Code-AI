"""API-based model manager for smart AI agents.

This module re-exports from api_models_fixed to avoid duplication.
All fixes are maintained in api_models_fixed.py.
"""

from .api_models_fixed import (
    APIModelManager,
    get_api_model_manager,
    OPENAI_CLIENT_AVAILABLE,
    _api_manager,
)

__all__ = [
    "APIModelManager",
    "get_api_model_manager",
    "OPENAI_CLIENT_AVAILABLE",
    "_api_manager",
]
