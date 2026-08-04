# Legal Data Flow & Privacy Compliance Report

**Audit Date:** July 22, 2026  
**Auditor:** Senior Technology Lawyer & Data Protection Specialist  
**Application:** ArrowEra-Code-AI Monorepo Architecture  
**Primary Applicable Regulations:** Digital Personal Data Protection Act, 2023 (DPDP Act, India)  

---

## Data Flow Diagram & Inventory

```
[ Browser / User Interface ] (apps/web)
          │
          │  HTTPS / TLS 1.3
          │  Header: x-csrf-token
          ▼
[ API Proxy & Security Gateway ] (apps/api - Node.js Express)
     │                     │                      │
     │ Rate Limiter        │ Auth & Validation    │ Config Loader
     ▼                     ▼                      ▼
[ Express Router ]    [ JWT / CSRF ]      [ Provider Abstraction ]
     │                                            │
     └──────────────────────┬─────────────────────┘
                            │
                            ▼
                [ Google Gemini API / LLM ]
                (External AI Processor)
```

---

## Data Categories & Regulatory Mapping

| Data Category | Specific Elements | Collection Point | Storage Location | Processing Purpose | Legal Basis (DPDP Act) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Account Identity** | Email, Display Name, Profile Photo | Login / OAuth | In-Memory DB / Cloud SQL | User Identification | Performance of Contract (Sec 6) |
| **AI Prompts** | Natural Language Text, Code Snippets | `/api/chat`, `/api/generate` | Transient API Memory | Code Generation & AI Analysis | User Consent / Performance of Contract |
| **Security Telemetry** | IP Address, User-Agent, Request Time | Gateway Middleware | Server Logs | DDoS Prevention & Rate Limiting | Legitimate Uses (Sec 7) |
| **Session State** | CSRF Secret, JWT Token | Cookies / Headers | Browser Cookie Store | CSRF & Auth Validation | Legitimate Uses (Security) |

---

## DPDP Act 2023 Compliance Readiness Assessment

| Requirement | Implementation Status | Technical Control | Gaps / Action Required |
| :--- | :--- | :--- | :--- |
| **Sec 5: Notice & Consent** | **Ready** | Multilingual notice ready in `/legal/PRIVACY_POLICY.md` | Display consent banner on first user signup |
| **Sec 6: Legal Basis** | **Ready** | Mapped to contract performance and legitimate security use | Maintain audit log of consent approvals |
| **Sec 8: Data Protection Officer** | **Ready** | DPO designated (`dpo@arrowera.ai`) | Formally register DPO with Data Protection Board upon board establishment |
| **Sec 12: Right to Erasure** | **Ready** | Data deletion policy documented in `/legal/PRIVACY_POLICY.md` | Implement automated API route `/api/user/delete` |
| **Sec 13: Grievance Redressal** | **Ready** | Statutory Grievance Policy generated in `/legal/GRIEVANCE_REDRESSAL_POLICY.md` | Ensure 24hr response workflow for `grievance@arrowera.ai` |
