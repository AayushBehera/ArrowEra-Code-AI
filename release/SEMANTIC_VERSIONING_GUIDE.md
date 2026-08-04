# ArrowEra-Code-AI — Semantic Versioning & Release Policy

**Standard:** SemVer 2.0.0 (`MAJOR.MINOR.PATCH`)

---

## 1. Version Number Structure
- **MAJOR (`x.0.0`)**: Breaking API changes, non-backward-compatible database schema migrations, major UI refactors.
- **MINOR (`0.x.0`)**: New backward-compatible features, addition of new AI cognitive routes or model providers.
- **PATCH (`0.0.x`)**: Backward-compatible bug fixes, security patches, performance optimizations.

---

## 2. Release Tagging Workflow
```bash
# Tagging a production release
git tag -a v1.0.0 -m "Release v1.0.0 - Production Baseline"
git push origin v1.0.0
```
