"""Basic tests for the skeleton project."""

import sys
import os
from unittest.mock import patch, MagicMock

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), os.pardir, "src")))

from llm_ai_coder.core.configuration_llama import LlamaConfig
from llm_ai_coder.core.modeling_llama_complete import LlamaModel


def test_config_defaults():
    cfg = LlamaConfig()
    assert cfg.hidden_size > 0


def test_model_forward():
    cfg = LlamaConfig()
    with patch("llm_ai_coder.core.modeling_llama_complete.AutoTokenizer.from_pretrained") as mock_tokenizer, \
         patch("llm_ai_coder.core.modeling_llama_complete.AutoModelForCausalLM.from_pretrained") as mock_model:
        mock_tokenizer_instance = MagicMock()
        mock_tokenizer_instance.pad_token = None
        mock_tokenizer_instance.eos_token = "<eos>"
        mock_tokenizer.return_value = mock_tokenizer_instance

        mock_model_instance = MagicMock()
        mock_model_instance.return_value = [1, 2, 3]
        mock_model.return_value = mock_model_instance

        model = LlamaModel(cfg)
        out = model.forward([1, 2, 3])
        assert isinstance(out, list)
