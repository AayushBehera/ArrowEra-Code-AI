# ArrowEra-Code-AI — Master Release Checklist

**Release Target:** v1.0.0 Production Baseline  
**Engineering Standard:** SRE & Release Engineering Protocols  

---

## 1. Code Quality & Build Verification
- [ ] All TypeScript type errors resolved (`npm run typecheck`).
- [ ] Linter passing cleanly without fatal errors (`npm run lint`).
- [ ] Production build succeeds cleanly producing CommonJS bundle (`npm run build`).
- [ ] No hardcoded secrets or production keys in Git commits (`npm audit` clean).

---

## 2. Environment & Configuration
- [ ] Centralized `.env.example` verified against `packages/shared/src/config-schema.ts`.
- [ ] Backend API variables (`GEMINI_API_KEY`, `JWT_SECRET`) populated in target Cloud Run / Hosting platform secrets store.
- [ ] Security flag `ENABLE_CSRF_PROTECTION=true` configured for production environment.

---

## 3. Documentation & Governance
- [ ] `/legal` terms updated with company details in `/legal/COMPANY_INFO.md`.
- [ ] OpenAPI documentation available at `/api/docs` and verified up to date.
- [ ] SRE rollback procedures documented in `/release/ROLLBACK_GUIDE.md`.

---

## 4. Final Sign-off
- **Lead Architect:** AppSec & Cloud SRE Lead  
- **Sign-off Date:** July 22, 2026  
