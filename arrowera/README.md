# ArrowEra Code AI

**Enterprise Multi-Model AI Platform**

A unified AI operating platform where users can connect and switch between dozens of AI providers through a single interface.

## Features

### Multi-Model Support

**Local Models:**
- Ollama
- llama.cpp
- GGUF models
- MLX models
- vLLM deployments
- Local OpenAI-compatible endpoints

**Cloud Models:**
- OpenAI (GPT-4, GPT-4o, GPT-4o-mini)
- Anthropic (Claude 3 Opus/Sonnet/Haiku)
- Google Gemini
- Groq
- OpenRouter
- DeepSeek
- Mistral
- Together AI
- Fireworks
- Cohere
- Azure OpenAI
- AWS Bedrock

### Core Capabilities

- **Dynamic Provider Switching** - Change models without changing application logic
- **Smart Routing** - Automatic routing based on cost, latency, context size, and capabilities
- **Load Balancing** - Round Robin, Least Latency, Weighted, Cost Optimized
- **AI Agents** - Tool calling, memory, planning, reflection, multi-agent collaboration
- **RAG** - Document ingestion, vector search, hybrid retrieval
- **Memory System** - Short-term, long-term, knowledge, and agent memory

## Installation

```bash
pip install -e .
```

## Quick Start

### CLI

```bash
# Start interactive chat
arrowera chat

# List available models
arrowera models

# Check system health
arrowera doctor

# Start API server
arrowera serve
```

### Python SDK

```python
from arrowera import ModelRouter, AgentEngine, RAGEngine

# Initialize components
router = ModelRouter()
agent_engine = AgentEngine(model_router=router)
rag = RAGEngine()

# Set provider and model
await router.set_provider("ollama", "qwen2.5-coder:7b")

# Generate response
from arrowera.core.providers.base import ChatMessage

messages = [ChatMessage(role="user", content="Hello!")]
result = await router.generate(messages)
print(result.content)

# Switch provider seamlessly
await router.set_provider("openai", "gpt-4o", api_key="sk-...")
result = await router.generate(messages)
```

### REST API

```bash
# Start server
arrowera serve --port 8000

# Chat endpoint
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"messages": [{"role": "user", "content": "Hello!"}]}'
```

## Architecture

```
arrowera/
├── cli/           # Command-line interface
├── api/           # REST API server
├── sdk/           # Python SDK
├── core/          # Core engine
│   ├── models/    # Model implementations
│   ├── agents/    # Agent framework
│   ├── memory/    # Memory management
│   ├── rag/       # RAG engine
│   ├── tools/     # Tool definitions
│   ├── providers/ # Provider adapters
│   └── orchestration/  # Routing & load balancing
├── web/           # Web UI (React/TypeScript)
├── deployments/   # Docker, Kubernetes configs
└── tests/         # Test suite
```

## Configuration

Create `~/.arrowera/config.json`:

```json
{
  "default_provider": "ollama",
  "default_model": "qwen2.5-coder:7b",
  "api_keys": {
    "openai": "sk-...",
    "anthropic": "sk-ant-...",
    "openrouter": "..."
  }
}
```

Or use environment variables:

```bash
export OPENAI_API_KEY=sk-...
export ANTHROPIC_API_KEY=sk-ant-...
export OPENROUTER_API_KEY=...
export OLLAMA_URL=http://localhost:11434
```

## Deployment

### Docker

```bash
docker compose up -d
```

### Kubernetes

```bash
kubectl apply -f deployments/kubernetes/
```

## License

MIT License - see LICENSE file for details.

## Brand

**ArrowEra Code AI** is the exclusive brand name for this platform. No external platform names, credits, or references appear in the codebase.
