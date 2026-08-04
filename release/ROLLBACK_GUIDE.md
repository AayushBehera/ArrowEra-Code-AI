# ArrowEra-Code-AI — Site Reliability Rollback Guide

**SRE Protocol:** Emergency Deployment Rollback & Recovery  

---

## 1. Immediate Rollback Triggers
Rollback MUST be initiated immediately if:
1. `GET /health` returns 5xx errors for > 2 consecutive minutes.
2. Unhandled runtime crashes occur due to missing environment variables.
3. High-severity security vulnerability identified in live traffic.

---

## 2. Docker / Cloud Run Rollback Procedure
```bash
# 1. Revert container image traffic to previous stable tag
gcloud run services update-traffic arrowera-api --to-revisions=arrowera-api-previous=100

# 2. Or redeploy previous stable Docker container
docker compose -f docker/docker-compose.yml up -d --build
```

---

## 3. Post-Rollback Diagnostics
- Inspect container runtime logs for crash stack traces.
- Verify fallback mode switches safely to offline simulation if Gemini key is revoked.
