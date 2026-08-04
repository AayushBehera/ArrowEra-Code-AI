# Changelog — ArrowEra-Code-AI Platform

All notable changes to the ArrowEra-Code-AI platform will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] - 2026-07-22

### Added
- **Dynamic Releases Endpoint & Route**: Integrated live `CHANGELOG.md` parser into backend `/api/changelog` and frontend `/releases` route.
- **Environment Validator Module**: Added startup environment configuration audit in `apps/api/src/config/validator.ts` with graceful fallback logging.
- **Living Legal & Security Suite**: Integrated interactive `/privacy`, `/security`, `/ai-policy`, `/developers`, `/roadmap`, and `/status` pages directly into application navigation.
- **Automated Security Checklist API**: Implemented `/api/security-checklist` returning real-time status for reverse proxy trust, security headers, rate limiting, and CSRF protection.
- **Cookie Consent Banner**: Integrated DPDP Act 2023 compliant cookie banner with `localStorage` state persistence.

### Changed
- **Zero-Leak Backend Proxy**: Ensured all Gemini API interactions flow strictly through backend endpoints (`/api/chat`, `/api/batch-analyze`) preventing API key exposure.
- **Unified Router Shell**: Expanded workspace layout with three clean navigation sections: AI Workspace, Platform & System, and Governance & Legal.

### Security
- **Double-Submit CSRF Cookies**: Configured `csrf-csrf` protection handler at `/api/csrf-token`.
- **Global Rate Limiting**: Enabled 100 requests / 15 min global rate limit and 30 requests / min AI generation threshold.

---

## [0.9.0] - 2026-07-15

### Added
- **Multi-Page AI Workspace**: Added Chat, Batch Analysis, Pattern Report, Drift Analysis, Fingerprint, AI Training, and Automation workflow views.
- **In-Memory & SQLite Mock Persistence**: Centralized session state storage for conversational memory and cognitive metrics.
- **OpenAPI 3.0 Specification**: Interactive Swagger UI auto-hosted at `/api/docs`.

### Fixed
- **Container Port Binding**: Fixed explicit 3000 port routing behind Nginx reverse proxy.
