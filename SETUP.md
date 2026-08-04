# Part 5: Configuration & Requirements Setup

## Installation

```bash
# 1. Install Python dependencies
pip install -r requirements.txt

# 2. For GPU support (CUDA 12.1)
pip install torch>=2.4.0 --index-url https://download.pytorch.org/whl/cu121
pip install flash-attn --no-build-isolation

# 3. For training
pip install accelerate deepspeed wandb

# 4. For vLLM (optional, for 10-100x speedup)
pip install vllm
```

## Configuration

1. Copy `.env.example` to `.env`
2. Edit `.env` with your settings
3. Update `configs/pretrain/8b-pretrain.yaml` for training

## Directory Structure to Create

```bash
mkdir -p data/pretrain-packed
mkdir -p checkpoints/runs
mkdir -p logs
```

## Environment Variables

- `MODEL_NAME`: Model to load (default: nexus-llm-8b)
- `QUANTIZATION`: int8, int4, gptq, awq, or none
- `VLLM_ENABLED`: Use vLLM for faster inference
- `PORT`: API server port (default: 8000)
- `CUDA_VISIBLE_DEVICES`: Which GPUs to use

See `.env.example` for all options.
