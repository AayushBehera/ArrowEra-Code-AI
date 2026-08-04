# ArrowEra Architecture & Clean-Room Layout

## Overview

ArrowEra-Code-AI is structured into a clean monorepo architecture separating the frontend client, backend API server, shared schema, and configuration modules.

```text
ArrowEra-Code-AI/
├── apps/
│   ├── web/                 # Web Frontend (Vite Single Page Application)
│   └── api/                 # Express Backend API
│       ├── src/
│       │   ├── config/      # Centralized environment, security, database & AI provider config
│       │   ├── routes/      # Isolated REST endpoints (health, chat, cognitive, training, automation)
│       │   └── app.ts       # Express application factory
├── packages/
│   ├── shared/              # Shared TypeScript definitions & config validation schema
│   └── config/              # Central configuration manifests
├── docker/                  # Multi-container Docker compose definitions
├── docs/                    # Architecture & API documentation
├── .env.example             # Documented environment variable template
├── .gitignore               # Strict git ignore patterns for secrets
├── server.ts                # Main application entry point for runtime server
└── package.json
```

## Security & Environment Variable Isolation

1. **Frontend (`apps/web`)**: Contains zero secret keys. Communicates strictly via HTTPS REST endpoints with the backend.
2. **Backend (`apps/api`)**: Responsible for all external AI integrations (Google Gemini, OpenAI, Anthropic, OpenRouter, Ollama) and database access.
3. **Configuration Loader (`apps/api/src/config/env.ts`)**: Validates environment variables upon server boot to fail fast and ensure typed configuration imports rather than direct `process.env` scattering.

## Phase 1 Refactor Status

- [x] Separate frontend (`apps/web`) and backend (`apps/api`).
- [x] Centralized configuration module (`apps/api/src/config/env.ts`, `ai.ts`, `providers.ts`, `database.ts`, `security.ts`).
- [x] Replaced direct `process.env` usage across logic files with validated config imports.
- [x] Grouped, complete `.env.example` template created.
- [x] All AI provider keys and credentials isolated behind backend `/api/*` endpoints.
- [x] Clean compilation pipeline using `esbuild` for production runtime (`dist/server.cjs`).
