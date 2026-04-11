"""Functional LlamaModel wrapper using HuggingFace Transformers.
"""

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer
from .configuration_llama import LlamaConfig

class LlamaModel:
    """Wrapper for a functional LLM derived from transformers."""
    
    def __init__(self, config: LlamaConfig):
        self.config = config
        self.tokenizer = AutoTokenizer.from_pretrained(config.model_name)
        self.model = AutoModelForCausalLM.from_pretrained(
            config.model_name,
            torch_dtype=torch.float16 if config.device == "cuda" else torch.float32,
            device_map=config.device if config.device == "cuda" else None
        )
        
        if self.tokenizer.pad_token is None:
            self.tokenizer.pad_token = self.tokenizer.eos_token

    def forward(self, input_ids):
        """Standard forward pass through the model."""
        return self.model(input_ids)

    def generate(self, prompt: str, max_length: int = None, temperature: float = None):
        """Generate text from the provided prompt."""
        max_tokens = max_length or self.config.max_new_tokens
        temp = temperature or self.config.temperature
        
        inputs = self.tokenizer(prompt, return_tensors="pt").to(self.config.device)
        
        outputs = self.model.generate(
            **inputs,
            max_new_tokens=max_tokens,
            temperature=temp,
            do_sample=True,
            pad_token_id=self.tokenizer.pad_token_id
        )
        
        return self.tokenizer.decode(outputs[0], skip_special_tokens=True)
