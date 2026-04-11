"""Simple entrypoint to instantiate and run the model stub."""

from .configuration_llama import LlamaConfig
from .modeling_llama_complete import LlamaModel


def main():
    config = LlamaConfig()
    model = LlamaModel(config)
    prompt = "Hello world"
    output = model.generate(prompt, max_length=10)
    print(f"Prompt: {prompt}")
    print(f"Generated: {output}")


if __name__ == "__main__":
    main()
