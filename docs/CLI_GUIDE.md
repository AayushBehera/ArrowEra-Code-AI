# LLM AI Coder - CLI Documentation

## Overview

**LLM AI Coder** is an advanced, production-ready command-line interface for running large language models entirely locally, with no internet required.

Features:
- 💬 **Interactive Chat** - Full conversational AI with history
- 🧠 **Chain-of-Thought Reasoning** - Step-by-step problem solving
- 🔍 **Semantic Search** - Search indexed documents with embeddings
- 📊 **Text Analysis** - Sentiment, keywords, summarization
- 🚀 **CPU & GPU Support** - Automatic device detection
- 🎨 **Rich Terminal UI** - Colored output, formatted tables, progress spinners
- 📦 **Local Model Management** - Download and manage models locally
- 🔒 **100% Private** - No data leaves your machine

## Installation

### 1. Basic Setup

```powershell
# Navigate to project directory
cd "C:\Users\AAYUSH BEHERA\Downloads\LLM AI CODER"

# Install dependencies
pip install click rich transformers torch sentence-transformers

# Verify installation
python llm.py --version
```

### 2. GPU Support (Optional)

For CUDA-enabled GPUs:

```powershell
# Uninstall CPU torch
pip uninstall torch -y

# Install GPU version (for CUDA 12.1)
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu121

# Test GPU
python llm.py info
```

## Quick Start

### Start Interactive Chat

```powershell
python llm.py chat
```

Then:
- Type messages naturally
- Type `/help` for commands
- Type `/quit` to exit (history is saved)

Example:
```
You: Hello! What is quantum computing?
Assistant: Quantum computing is a paradigm of computation that uses quantum bits...

You: Can you explain that more simply?
Assistant: Sure! Imagine a regular computer uses coins that are either heads or tails...

You: /quit
```

### Generate Text from Prompt

```powershell
python llm.py generate "Write a short poem about AI"
python llm.py generate "Translate to French: Hello, how are you?" --tokens 64
python llm.py generate "List 5 benefits of Python" --temperature 0.5
```

### Step-by-Step Reasoning

```powershell
python llm.py reason "How many planets are in our solar system and why?"
python llm.py reason "What is 23 * 47 and show your work" --steps 5
```

### Explain Concepts

```powershell
python llm.py explain "Photosynthesis"
python llm.py explain "Machine Learning"
```

### Text Analysis

```powershell
# Sentiment Analysis
python llm.py sentiment "I love this product! It's amazing!"
# Output: 😊 POSITIVE

# Extract Keywords
python llm.py keywords "Artificial intelligence is revolutionizing healthcare..."

# Summarize Text
python llm.py summarize "Long text here..." --max-length 100
```

### Semantic Search

#### Step 1: Index Documents

```powershell
# Create a text file with documents
# Each paragraph (separated by blank line) becomes a searchable document
python llm.py index documents.txt
```

#### Step 2: Search

```powershell
python llm.py search "machine learning algorithms" --top-k 5
```

## Commands Reference

### Chat Management

```powershell
python llm.py chat                  # Start interactive chat session
python llm.py chat --model gpt2    # Use specific model
```

Inside chat, use these commands:
- `/quit` - Exit and save history
- `/clear` - Clear chat history
- `/help` - Show help
- `/save` - Manually save history

### Text Generation

```powershell
python llm.py generate "prompt"                  # Basic generation
python llm.py generate "text" --tokens 256      # More tokens
python llm.py generate "text" --temperature 0.9 # More creative
python llm.py generate "text" --model gpt2     # Specific model
```

Parameters:
- `--tokens` (default: 128) - Maximum tokens to generate
- `--temperature` (default: 0.7) - Creativity (0.0-2.0)
  - Lower = more deterministic
  - Higher = more creative
- `--model` - HuggingFace model ID

### Reasoning & Analysis

```powershell
python llm.py reason "problem"             # 3-step reasoning
python llm.py reason "problem" --steps 5  # 5-step reasoning

python llm.py explain "concept"            # Explain a concept
python llm.py summarize "text"             # Summarize text
python llm.py keywords "text"              # Extract keywords
python llm.py sentiment "text"             # Analyze sentiment
```

### Document Search

```powershell
python llm.py index documents.txt          # Index document file
python llm.py search "query"               # Search indexed docs
python llm.py search "query" --top-k 10   # Get top 10 results
```

### System Management

```powershell
python llm.py models                       # Show current model info
python llm.py models --model gpt2         # Load different model
python llm.py config                       # Show configuration
python llm.py info                         # Show system info
```

## Configuration

Configuration is stored in `~/.llm_ai_coder/config.json`:

```json
{
  "model": "distilbert-base-uncased",
  "device": "cpu",
  "max_tokens": 512,
  "temperature": 0.7,
  "top_p": 0.95,
  "streaming": true,
  "quantized": false
}
```

Edit directly or use:
```powershell
python llm.py config
```

## Recommended Models

Small & Fast (< 500MB):
```powershell
python llm.py chat --model distilgpt2
python llm.py chat --model gpt2
python llm.py chat --model EleutherAI/pythia-70m
```

Balanced (500M - 2GB):
```powershell
python llm.py chat --model gpt2-medium
python llm.py chat --model EleutherAI/pythia-410m
```

Better Quality (> 2GB):
```powershell
python llm.py chat --model EleutherAI/pythia-1.4b
python llm.py chat --model facebook/opt-1.3b
```

> **Note**: First run downloads the model (~1-5GB depending on size). Subsequent runs use cached version.

## Advanced Usage

### Batch Processing

```powershell
# Process multiple prompts from a file
$prompts = @(
    "What is AI?",
    "Explain machine learning",
    "How do neural networks work?"
)

foreach ($prompt in $prompts) {
    python llm.py generate $prompt
    Write-Host "---"
}
```

### Using in Scripts

```python
import sys
from pathlib import Path

src_path = Path(__file__).parent / "src"
sys.path.insert(0, str(src_path))

from llm_ai_coder.cli import get_model_manager, get_config

# Initialize
manager = get_model_manager()
manager.load_model()

# Generate text
response = manager.generate("Write a story", max_tokens=256)
print(response)
```

### Custom Models

```powershell
# Use any HuggingFace model
python llm.py chat --model microsoft/DialoGPT-small
python llm.py chat --model facebook/opt-350m
python llm.py chat --model mosaicml/mpt-7b

# List available models: https://huggingface.co/models
```

## Troubleshooting

### "No module named 'torch'"

Install PyTorch:
```powershell
pip install torch
```

### "No module named 'transformers'"

Install HuggingFace Transformers:
```powershell
pip install transformers
```

### "CUDA not available, falling back to CPU"

GPU is not available or not detected. Using CPU is fine but slower. To fix:
1. Check NVIDIA drivers: `nvidia-smi`
2. Reinstall CUDA-enabled PyTorch

### Out of Memory

- Use a smaller model: `python llm.py chat --model distilgpt2`
- Reduce `--tokens`: `python llm.py generate "text" --tokens 64`
- Switch to CPU in config

### Slow Generation

- First run downloads model (~1-5GB)
- Use smaller model for faster inference
- Enable GPU if available
- Reduce max tokens

## Architecture

```
llm.py (entry point)
    │
    ├── cli/
    │   ├── cli.py          (Click commands)
    │   ├── models.py       (Model loading & inference)
    │   ├── chat.py         (Interactive chat)
    │   ├── features.py     (Search, reasoning, analysis)
    │   ├── formatting.py   (Rich terminal UI)
    │   └── config.py       (Configuration management)
    │
    └── ~/.llm_ai_coder/
        ├── config.json
        ├── chat_history.json
        ├── models/         (model cache)
        │   └── model_cache/
        ├── data/           (indexed documents)
        └── cache/          (embeddings cache)
```

## Performance Tips

1. **First Run**: Model download takes time. Be patient.
2. **GPU**: Dramatically faster than CPU (10x+)
3. **Smaller Models**: Trade quality for speed
4. **Streaming**: Reduces latency in chat mode
5. **Caching**: Models cached after first download

## Privacy & Security

✅ **100% Local**
- All processing on your machine
- No network calls (except model download)
- No data sent to external servers

✅ **Your Data, Your Control**
- Chat history saved locally
- Can be cleared anytime
- Encrypted storage supported

## Examples

### Example 1: Customer Service Bot

```powershell
python llm.py chat --model EleutherAI/pythia-410m

You: What are your store hours?
Assistant: I apologize, but I don't have access to store hours information...
```

### Example 2: Content Generation

```powershell
python llm.py generate "Write an engaging social media post about eco-friendly products" --temperature 0.9
```

### Example 3: Document Analysis

```powershell
# Create documents.txt with your content
python llm.py index documents.txt
python llm.py search "key topic"
python llm.py summarize "article text"
```

### Example 4: Problem Solving

```powershell
python llm.py reason "How to optimize a Python function for performance?" --steps 5
```

## Contributing

To extend the CLI:

1. Add new commands in `src/llm_ai_coder/cli/cli.py`
2. Create new modules in `src/llm_ai_coder/cli/`
3. Use `formatting` module for colored output
4. Use `get_model_manager()` for model access

Example new command:

```python
@cli.command()
@click.argument('input_file')
def custom_task(input_file):
    """My custom command."""
    from .formatting import print_header
    print_header("Custom Task")
    # Your implementation
```

## License & Credits

LLM AI Coder 2026  
Built with: PyTorch, Transformers, Click, Rich

## Support

For issues or questions:
1. Check `python llm.py info` for system status
2. Verify model installation
3. Check available memory
4. Try a smaller model

---

**Enjoy powerful, local LLM capabilities entirely from your terminal!** 🚀
