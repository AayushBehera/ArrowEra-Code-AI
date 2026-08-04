# Cookie Policy — ArrowEra-Code-AI

**Effective Date:** July 22, 2026  
**Version:** 1.0.0  

---

## 1. Overview

ArrowEra-Code-AI uses cookies and client-side storage mechanisms (such as `localStorage` and `sessionStorage`) to provide secure user authentication, maintain session states, enforce CSRF protection, and optimize user experience.

---

## 2. Types of Cookies & Storage We Use

| Name / Key | Purpose | Category | Expiration | Security Controls |
| :--- | :--- | :--- | :--- | :--- |
| `x-csrf-token` | Double-submit cookie used for Cross-Site Request Forgery protection | Strictly Necessary | Session | HttpOnly, SameSite=Lax |
| `arrowera_session` | Encrypted JWT token maintaining active user authentication | Strictly Necessary | 7 Days | HttpOnly, Secure, SameSite=Lax |
| `arrowera_theme` | Client preference for Dark/Light UI mode | Functional / Preferences | 1 Year | Client Storage (`localStorage`) |
| `arrowera_chat_history` | Offline cache of active chat session messages | Functional / Local State | Session | Client Storage (`localStorage`) |

---

## 3. Managing Cookie Preferences

Necessary cookies are strictly required for the core security and operation of the SaaS platform. You can configure your browser to block cookies, but doing so will prevent you from logging in or making authenticated API calls.
