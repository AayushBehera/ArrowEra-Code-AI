"""Basic tests for the skeleton project."""

import pytest

from llm_ai_coder.core.configuration_llama import LlamaConfig
from llm_ai_coder.core.modeling_llama_complete import LlamaModel


def test_config_defaults():
    cfg = LlamaConfig()
    assert cfg.hidden_size > 0


def test_model_forward():
    cfg = LlamaConfig()
    model = LlamaModel(cfg)
    out = model.forward([1, 2, 3])
    assert isinstance(out, list)
