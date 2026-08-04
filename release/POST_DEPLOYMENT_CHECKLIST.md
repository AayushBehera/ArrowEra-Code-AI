# ArrowEra-Code-AI — Post-Deployment Verification & Smoke Tests

---

## 1. Automated Health & API Sanity Checks
- [ ] `GET /health` returns HTTP 200 `{ status: "ready", model: "gemini-3.6-flash" }`.
- [ ] `GET /api/status` returns HTTP 200 `{ loaded: true }`.
- [ ] `GET /api/docs` loads interactive Swagger OpenAPI UI.
- [ ] `GET /api/csrf-token` returns valid CSRF token JSON.

---

## 2. Interactive Feature Sanity Tests
- [ ] Chat endpoint `POST /api/chat` responds with valid AI generation.
- [ ] Cognitive batch analysis `POST /api/batch-analyze` returns distortion metrics.
- [ ] Security headers verified (`X-Content-Type-Options: nosniff`, `Referrer-Policy`).
- [ ] Rate limit throttling verified (`429 Too Many Requests` after threshold limit).
