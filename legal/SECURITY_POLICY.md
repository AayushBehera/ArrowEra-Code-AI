# Enterprise Security & Responsible Disclosure Policy

**Effective Date:** July 22, 2026  
**Version:** 1.0.0  
**Contact:** security@arrowera.ai  

---

## 1. Security Architecture Overview

ArrowEra-Code-AI is built following **Zero Trust Architecture** and **Defense in Depth** principles:

- **Isolated API Backend**: All foundational model API keys (e.g. `GEMINI_API_KEY`) reside exclusively in backend process memory (`apps/api`) and are never exposed to browser client bundles.
- **CSRF & Session Security**: Double-submit cookie CSRF validation (`csrf-csrf`) and HTTP-only cookie support.
- **Rate Limiting & Throttling**: Strict IP-based rate limiting (`express-rate-limit`) protecting AI synthesis routes from exhaustion attacks.
- **Security Headers**: Enforced HTTP security headers (`nosniff`, `ALLOWALL` frame policies for authorized embeds, `strict-origin-when-cross-origin`, `Permissions-Policy`).
- **OpenAPI & Schema Validation**: Strict request body and route validation documented via `/api/docs` OpenAPI 3.0 specification.

---

## 2. Vulnerability Management & Responsible Disclosure

We welcome security researchers and developers to inspect our application and responsibly disclose any potential security vulnerabilities.

### Responsible Disclosure Guidelines:
1. Report findings directly to **security@arrowera.ai**.
2. Provide sufficient details, steps to reproduce, and proof-of-concept code where applicable.
3. Allow us reasonable time (minimum 30 days) to investigate and patch reported vulnerabilities before public disclosure.
4. Do NOT perform destructive testing, spamming, social engineering, or access unauthorized user data during research.

---

## 3. Incident Response Protocol

ArrowEra maintains an automated security incident response framework:
- **Triage**: P0/Critical vulnerability reports acknowledged within 24 hours.
- **Mitigation**: Immediate hotfix deployment via automated CI/CD pipeline.
- **Notification**: Affected users notified in accordance with Indian DPDP Act 2023 regulations in the event of confirmed data breaches.
