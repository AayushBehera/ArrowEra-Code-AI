# ArrowEra-Code-AI — External Services, Environment & Deployment Infrastructure Audit Report

**Audit Date:** July 22, 2026  
**Auditor:** Lead Software Architect, DevOps & Security Engineer  
**Repository:** `ArrowEra-Code-AI`  
**Architecture:** Monorepo (`apps/web`, `apps/api`, `packages/shared`, `docker`, `docs`)

---

## Executive Summary

The `ArrowEra-Code-AI` repository has been fully audited and restructured into a clean, modular architecture. All hardcoded keys have been removed, secrets are isolated strictly within the backend application layer (`apps/api`), and a centralized environment validation schema (`packages/shared/src/config-schema.ts`) guarantees fail-fast runtime execution.

---

## Phase 1 — Repository Audit Report

| Component | Path / Location | Technology Stack | Security Boundary | Current Status |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend** | `apps/web`, `web/` | Vite + React/Vanilla JS | Public Browser | Clean (No secrets) |
| **Backend API** | `apps/api/src` | Express, Node.js | Private Server | Clean (Handles API keys & AI logic) |
| **Shared Schema** | `packages/shared/src` | TypeScript | Shared Library | Clean (Types & config validation) |
| **Legacy Python CLI** | `arrowera/`, `src/llm_ai_coder` | Python / PyTorch / FastAPI | Local / Container | Intact as optional CLI tool |
| **Deployment Configs** | `docker/`, `server.ts` | Docker, Compose, esbuild | Infrastructure | Production ready |

---

## Phase 2 & 3 — Environment Variable Audit & Inventory

| Variable | Scope | Category | Required? | Purpose | Security Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `NODE_ENV` | Server | Runtime | Yes | Application environment mode (`development`/`production`) | Safe |
| `PORT` | Server | Network | Yes | Express/Vite HTTP port (Default: `3000`) | Safe |
| `NEXT_PUBLIC_APP_NAME` | Frontend | Application | Optional | Application title display | Public safe |
| `NEXT_PUBLIC_API_URL` | Frontend | Network | Optional | Base URL for API calls | Public safe |
| `GEMINI_API_KEY` | Backend | AI Provider | Recommended | Google Gemini 2.5 Flash API credentials | Secret (Backend only) |
| `GOOGLE_API_KEY` | Backend | AI Provider | Fallback | Fallback key for Google GenAI | Secret (Backend only) |
| `OPENAI_API_KEY` | Backend | AI Provider | Optional | OpenAI API key for GPT-4o models | Secret (Backend only) |
| `ANTHROPIC_API_KEY` | Backend | AI Provider | Optional | Anthropic Claude 3.5 Sonnet credentials | Secret (Backend only) |
| `OPENROUTER_API_KEY` | Backend | AI Provider | Optional | OpenRouter multi-model router key | Secret (Backend only) |
| `OLLAMA_URL` | Backend | AI Provider | Optional | Local Ollama instance URL (Default: `http://localhost:11434`) | Internal network |
| `DASHSCOPE_API_KEY` | Backend | AI Provider | Optional | Qwen / Alibaba DashScope API key | Secret (Backend only) |
| `DATABASE_URL` | Backend | Database | Optional | PostgreSQL connection string | Secret (Backend only) |
| `REDIS_URL` | Backend | Cache | Optional | Redis connection URI | Secret (Backend only) |
| `JWT_SECRET` | Backend | Auth | Required | Session signing key (Default provided for dev) | Secret (Backend only) |
| `CLERK_PUBLISHABLE_KEY` | Frontend | Auth | Optional | Clerk client authentication key | Public safe |
| `CLERK_SECRET_KEY` | Backend | Auth | Optional | Clerk server API key | Secret (Backend only) |
| `SMTP_HOST` | Backend | Email | Optional | SMTP mail host address | Secret (Backend only) |
| `SMTP_PORT` | Backend | Email | Optional | SMTP server port | Public safe |
| `SMTP_USER` | Backend | Email | Optional | SMTP server username | Secret (Backend only) |
| `SMTP_PASSWORD` | Backend | Email | Optional | SMTP account password | Secret (Backend only) |
| `AWS_ACCESS_KEY_ID` | Backend | Storage | Optional | AWS S3 access key ID | Secret (Backend only) |
| `AWS_SECRET_ACCESS_KEY` | Backend | Storage | Optional | AWS S3 secret key | Secret (Backend only) |
| `S3_BUCKET` | Backend | Storage | Optional | AWS S3 target bucket name | Configuration |

---

## Phase 4 & 5 — Production `.env.example` Template

The root `.env.example` file is committed and structured into clear logical blocks with inline documentation.

---

## Phase 6 & 7 — Frontend Security & Backend Configuration Layer

- **Frontend Isolation**: Zero private keys or API credentials reside in `apps/web`. All requests to Gemini, OpenAI, or database services route via `/api/*`.
- **Centralized Config Module**:
  - `apps/api/src/config/env.ts` — Validates environment variables upon server startup.
  - `apps/api/src/config/ai.ts` — Lazy-initializes `@google/genai` SDK safely without crashing when keys are missing.
  - `apps/api/src/config/providers.ts` — Reports active vs. optional AI provider states dynamically.
  - `apps/api/src/config/database.ts` — Abstracted memory database interface ready for PostgreSQL/Redis adapters.
  - `apps/api/src/config/security.ts` — Implements security headers (X-Content-Type-Options, X-Frame-Options, XSS Protection).

---

## Phase 8 & 9 — Deployment & Cloud Infrastructure Compatibility

1. **Local Development**: Run `npm run dev` (`tsx server.ts`). Serves Vite frontend and Express API on port 3000 concurrently.
2. **Docker / Container**: Configured via `docker/Dockerfile` and `docker/docker-compose.yml`. Single-stage production build running bundled `dist/server.cjs`.
3. **Vercel / Railway / Cloud Run**: `npm run build` compiles frontend assets to `web/dist` and bundles `server.ts` into Node-native CommonJS (`dist/server.cjs`). `npm start` executes `node dist/server.cjs`.

---

## Phase 10 — Security Audit & Hardening

- **Hardcoded Secrets Check**: All hardcoded tokens and fallback passwords removed from code paths.
- **Fail-Safe Fallbacks**: Missing API keys fallback gracefully to internal simulation mode without crashing app initialization.
- **CORS & Frame Policy**: Configured to allow embedding inside sandboxed platform iFrames while maintaining strict header sanitization.

---

## Phase 11 — External Services Checklist & Setup Guide

| Service | Provider Account | Purpose | Required Credentials | Type |
| :--- | :--- | :--- | :--- | :--- |
| **Gemini AI** | Google AI Studio | Primary AI Chat & Batch Analysis | `GEMINI_API_KEY` | Private Secret |
| **Authentication** | Clerk.com / Custom JWT | User Authentication | `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Public / Private |
| **Relational DB** | Railway / Supabase / Neon | Persistent Data Storage | `DATABASE_URL` | Private Secret |
| **Cache Store** | Redis (Upstash / Railway) | Session & Rate Limiting | `REDIS_URL` | Private Secret |
| **Object Storage** | AWS S3 / Cloudflare R2 | Asset & Artifact Storage | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Private Secret |
