"""Training script entrypoint.

Original file contained 400 lines orchestrating data loaders and training loops.
This minimal stub simply invokes the core training function.
"""

from llm_ai_coder.core.configuration_llama import LlamaConfig
from llm_ai_coder.core.training_module import train


def main():
    config = LlamaConfig()
    train(config)


if __name__ == "__main__":
    main()
