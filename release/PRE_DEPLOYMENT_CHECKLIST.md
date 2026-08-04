# ArrowEra-Code-AI — Pre-Deployment & Infrastructure Verification Checklist

**Environment Target:** Cloud Run / Docker Container / Railway / Vercel  

---

## 1. Secrets & Variable Injection
- [ ] Verify `GEMINI_API_KEY` is provisioned in backend environment variables.
- [ ] Verify `JWT_SECRET` is set to a cryptographically secure 256-bit string.
- [ ] Verify `NODE_ENV=production` is set in container environment.
- [ ] Verify `PORT=3000` is exposed for Nginx reverse proxy routing.

---

## 2. Infrastructure & Container Health
- [ ] Container image built using multi-stage `docker/Dockerfile`.
- [ ] Health check endpoint `/health` returns HTTP 200 with `{ "status": "ready" }`.
- [ ] Reverse proxy trust enabled via `app.set("trust proxy", 1)`.
