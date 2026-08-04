# Privacy Policy — ArrowEra-Code-AI

**Effective Date:** July 22, 2026  
**Version:** 1.0.0  
**Governing Law:** Digital Personal Data Protection Act, 2023 (DPDP Act, India) & Information Technology Act, 2000  

---

## 1. Introduction & Scope

ArrowEra Technologies ("Company", "we", "us", or "our") operates the **ArrowEra-Code-AI** SaaS platform, accessible via web interfaces, APIs, and associated cloud services. This Privacy Policy explains how we collect, process, store, disclose, and safeguard your personal data when you interact with our platform.

By accessing or using ArrowEra-Code-AI, you acknowledge that you have read and understood this Privacy Policy.

---

## 2. Personal Data We Collect

We collect minimal data necessary to fulfill SaaS functionalities and developer services:

1. **Account & Authentication Data**:
   - Email address, display name, profile photo (if provided via OAuth providers like Clerk, Google, or GitHub).
   - Session identifiers, salted JWT tokens, hashed credentials.
2. **AI Input Prompts & Code Artifacts**:
   - User-submitted natural language prompts, code snippets, architectural parameters, and system inputs sent to backend proxy endpoints.
3. **Technical & Telemetry Data**:
   - IP address, user-agent string, operating system type, browser type, request timestamps, API bandwidth metrics, rate-limiting tokens.
4. **Cookies & Client Storage**:
   - Essential session cookies (`x-csrf-token`, session cookies) required for CSRF double-submit validation and persistent local state.

---

## 3. Purpose & Legal Basis for Data Processing

Under Section 6 of the **Digital Personal Data Protection Act, 2023 (DPDP Act, India)**, we process personal data based on explicit consent or legitimate use:

- **Service Delivery**: Processing prompt inputs to generate AI responses, code routines, and architectural analysis.
- **Account Security & Abuse Prevention**: Monitoring rate limits (`express-rate-limit`), preventing DDoS, detecting prompt injection, and validating CSRF tokens.
- **Platform Analytics**: Aggregating anonymous cognitive pattern metrics to optimize system performance.

---

## 4. Third-Party AI Services & Data Transfer

ArrowEra-Code-AI acts as a secure API proxy layer between users and foundational LLM providers:

- **Google AI Studio / Gemini API**: User prompts route through our backend server (`/api/chat`). Prompts are NOT used by default for training foundational public models unless explicitly opted-in under customer enterprise contracts.
- **Cloud Hosting Infrastructure**: Hosted on secure sandboxed container instances (Google Cloud Run / Railway / Vercel).

---

## 5. User Rights Under DPDP Act 2023

Data Principals (Users) possess the following statutory rights:

1. **Right to Access & Summary**: Request a breakdown of personal data processed by ArrowEra.
2. **Right to Correction & Erasure**: Request correction of inaccurate data or complete erasure of user account records (`/api/user/delete`).
3. **Right of Grievance Redressal**: File formal complaints directly with our Data Protection Officer (`dpo@arrowera.ai`).
4. **Right to Nominate**: Nominate an individual to exercise rights in the event of death or incapacity.

---

## 6. Retention & Security Controls

- **Encryption in Transit & At Rest**: All API traffic is enforced over TLS 1.3/HTTPS. Environment variables and secrets are isolated exclusively in backend runtime environments (`apps/api`).
- **Data Retention**: Chat session history is retained in local/cloud storage until deleted by the user or after 365 days of account inactivity.

---

## 7. Contact & Grievance Redressal

For privacy inquiries or statutory rights requests:

- **Data Protection Officer (DPO):** dpo@arrowera.ai  
- **Grievance Officer:** grievance@arrowera.ai  
- **Office Address:** ArrowEra Technologies, 4th Floor, Innovation Tower, Cyber City, HSR Layout, Bengaluru, Karnataka, 560102, India  
