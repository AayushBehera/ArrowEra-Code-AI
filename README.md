# ARROWERA AI CODE

> A full-stack AI analysis platform powered by **Qwen 2.5** — combining a multi-page web dashboard, a FastAPI backend, and a CLI interface into one cohesive system.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.10%2B-blue)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.104%2B-009688)](https://fastapi.tiangolo.com)
[![Vite](https://img.shields.io/badge/Vite-5.x-646CFF)](https://vitejs.dev)

---

## What Is ARROWERA AI?

ARROWERA AI is a **behavioral AI engine and multi-page analysis platform** that processes natural language through a structured cognitive pipeline. It detects cognitive distortions, generates CBT reframes, scores clarity, profiles thinking patterns, and tracks drift over time — all powered by Qwen 2.5 (local or cloud).

The system is designed as a complete product:

- **Web Dashboard** — multi-page React-style SPA served by FastAPI
- **REST API** — FastAPI backend with full analysis, training, and automation endpoints
- **CLI** — terminal interface for direct model interaction and analysis
- **AI Training Module** — dataset builder, curation pipeline, and training simulator
- **Agent Automation** — goal-to-workflow AI planning engine

---

## Features

| Feature | Description |
|---|---|
| 💬 **Chat** | Conversational AI workspace with session history and Qwen 2.5 responses |
| 📦 **Batch Analysis** | Process multiple texts at once with aggregated distortion and clarity metrics |
| 📊 **Pattern Report** | Identify dominant cognitive distortions and clarity trends from stored data |
| 📈 **Drift Analysis** | Compare baseline vs. current thinking to detect positive or negative drift |
| 🧠 **Cognitive Fingerprint** | Generate a structured cognitive profile: thinking style, complexity, biases |
| 🎓 **AI Training** | Build, curate, and export training datasets; simulate the training pipeline |
| 🤖 **Automation** | Convert a goal into a step-by-step AI-generated workflow plan |
| ⚙️ **Engine Status** | Live model status, request counts, and system health panel |

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    ARROWERA AI SYSTEM                   │
├──────────────────┬──────────────────┬───────────────────┤
│   Frontend (Web) │  Backend (API)   │   AI Engine       │
│                  │                  │                   │
│  Vite + Vanilla  │  FastAPI         │  Qwen 2.5 Coder   │
│  JS SPA          │  Python 3.10+    │  (local or cloud) │
│  /web             │  /src/llm_ai_   │                   │
│                  │  coder/core/     │  OpenRouter API   │
│  7 pages:        │                  │  DashScope API    │
│  /chat           │  inference_      │  Ollama (local)   │
│  /batch          │  server.py       │                   │
│  /patterns       │                  │                   │
│  /drift          │  SQLite DB       │                   │
│  /fingerprint    │  (persistent     │                   │
│  /training       │   storage)       │                   │
│  /automation     │                  │                   │
├──────────────────┴──────────────────┴───────────────────┤
│                    CLI Interface                         │
│              /src/llm_ai_coder/cli/                     │
└─────────────────────────────────────────────────────────┘
```

---

## Project Structure

```
ArrowEra-Code-AI/
├── src/
│   └── llm_ai_coder/
│       ├── api/              # FastAPI entrypoint + static fallback
│       ├── cli/              # CLI interface (chat, config, models)
│       └── core/             # AI engine, analysis, database, training
│           ├── ai_core.py            # Unified AI generation layer
│           ├── analysis_engine.py    # Distortion, CBT, clarity pipeline
│           ├── inference_server.py   # FastAPI app + all API routes
│           ├── database.py           # SQLite persistence layer
│           ├── training_pipeline.py  # Dataset builder and trainer
│           └── automation_engine.py  # Goal-to-workflow planner
├── web/
│   ├── src/
│   │   ├── app.js      # SPA router and all page logic
│   │   ├── views.js    # HTML rendering for all 7 pages
│   │   ├── api.js      # Fetch wrapper
│   │   ├── config.js   # Routes and initial state
│   │   ├── utils.js    # Formatters and helpers
│   │   └── style.css   # Full UI stylesheet
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── tests/
│   ├── bonus_tests.py
│   └── test_run_model.py
├── docs/
│   ├── ARCHITECTURE.md
│   └── CLI_GUIDE.md
├── configs/
├── .env.example          # Template — copy to .env and fill keys
├── requirements.txt      # Full Python dependencies
├── requirements-minimal.txt
├── LICENSE
└── README.md
```

---

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+ (for frontend dev server)
- An API key from [OpenRouter](https://openrouter.ai) (free tier) **or** a local [Ollama](https://ollama.com) install

---

### 1. Clone the Repository

```bash
git clone https://github.com/AayushBehera/ArrowEra-Code-AI.git
cd ArrowEra-Code-AI
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Open `.env` and add your API key:

```env
# Recommended — free tier available
OPENROUTER_API_KEY=your_openrouter_key_here

# OR use local Ollama (no key needed)
OLLAMA_URL=http://localhost:11434
```

### 3. Install Backend Dependencies

```bash
# Full install (includes torch for local models)
pip install -r requirements.txt

# Minimal install (API-only mode, faster)
pip install -r requirements-minimal.txt
```

### 4. Start the Backend

```bash
cd src
uvicorn llm_ai_coder.core.inference_server:app --reload --port 8000
```

The API is now live at `http://localhost:8000`.

### 5. Start the Frontend (Development)

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

> **Production mode:** The FastAPI server also serves the built frontend directly. Run `npm run build` inside `web/`, then access everything at `http://localhost:8000`.

---

## Using the CLI

```bash
# Set Python path
export PYTHONPATH=src   # Linux/macOS
set PYTHONPATH=src      # Windows

# Start interactive chat
python -m llm_ai_coder.cli.cli chat

# CLI commands
/help          Show available commands
/load <model>  Switch AI model
/tokens <n>    Set max generation tokens
/clear         Clear conversation history
/quit          Exit and save history
```

---

## API Reference

All endpoints are served at `http://localhost:8000`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Model status and health check |
| POST | `/api/chat` | Send a chat message, get AI response |
| POST | `/api/generate` | Raw text generation |
| POST | `/api/analyze` | Full cognitive analysis pipeline |
| POST | `/api/batch-analyze` | Analyze multiple texts |
| POST | `/api/pattern-report` | Generate pattern report from stored data |
| POST | `/api/drift-analysis` | Compare baseline vs. current text |
| POST | `/api/generate-fingerprint` | Generate cognitive fingerprint |
| GET | `/api/training/stats` | Training dataset statistics |
| GET | `/api/training/dataset` | Retrieve stored training samples |
| POST | `/api/training/curate` | Mark high-quality samples as curated |
| POST | `/api/training/export` | Export dataset as JSON |
| POST | `/api/automation/plan` | Generate AI automation workflow |
| GET | `/api/system-status` | Full system metrics |

---

## Supported AI Backends

| Backend | Setup | Notes |
|---------|-------|-------|
| **OpenRouter** | `OPENROUTER_API_KEY=...` | Recommended. Free tier. Access to Qwen 2.5, GPT-4o, Claude |
| **DashScope (Qwen)** | `DASHSCOPE_API_KEY=...` | Official Alibaba Cloud Qwen API |
| **OpenAI** | `OPENAI_API_KEY=...` | GPT-4o and compatible models |
| **Ollama** | Install Ollama locally | No API key. Run `ollama pull qwen2.5-coder:7b` |
| **Local HuggingFace** | Install `torch` + `transformers` | Downloads model on first run |

---

## Running Tests

```bash
pytest tests/ -v
```

---

## Future Improvements

- [ ] Streaming responses (SSE / WebSocket)
- [ ] User authentication and multi-user sessions
- [ ] Fine-tuning pipeline with LoRA support
- [ ] Export analysis reports as PDF
- [ ] Voice input via Whisper integration
- [ ] Docker Compose deployment configuration
- [ ] Grafana dashboard for system metrics

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Commit your changes: `git commit -m "feat: add your feature"`
4. Push and open a Pull Request

Please follow [Conventional Commits](https://www.conventionalcommits.org/) for commit messages.

---

## License

This project is licensed under the **MIT License** — see [LICENSE](LICENSE) for details.

---

## Author

**Aayush Behera**
- GitHub: [@AayushBehera](https://github.com/AayushBehera)

---

> Built with FastAPI · Qwen 2.5 · Vite · SQLite · Python 3.10+
