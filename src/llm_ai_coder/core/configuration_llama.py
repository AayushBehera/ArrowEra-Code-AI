# Configuration definitions for the LLaMA transformer model.

"""Expanded configuration for LLaMA model with all relevant parameters.
"""

from dataclasses import dataclass

@dataclass
class LlamaConfig:
    model_name: str = "gpt2"  # default model name, can be overridden via config
    hidden_size: int = 4096
    num_layers: int = 24
    vocab_size: int = 32000
    max_sequence_length: int = 2048
    max_new_tokens: int = 256
    temperature: float = 0.7
    top_p: float = 0.95
    top_k: int = 50
    device: str = "cpu"

    def to_dict(self) -> dict:
        return self.__dict__
