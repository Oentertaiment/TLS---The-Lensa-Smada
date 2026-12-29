# Security Policy

The security of **THE LENSA SMADA (TLS)** — the official school journalism portal and content management system of **SMA Negeri 2 Baubau** — is a priority for our maintainers and editorial team. We appreciate the efforts of security researchers and contributors who help keep this project secure through responsible disclosure.

---

## Supported Versions

Only the current active release deployed to production and the default branch (`main`) receive security updates.

| Version | Supported |
| :--- | :---: |
| `1.0.x` (`main` / [tlsmada.vercel.app](https://tlsmada.vercel.app)) | ✅ |
| `< 1.0.0` | ❌ |

---

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues, pull requests, or public discussion channels.**

If you discover a security vulnerability in this repository or its production deployment, please report it privately using one of the following methods:

1. **GitHub Private Vulnerability Reporting (Preferred)**  
   Submit a confidential security advisory directly through GitHub:  
   https://github.com/Oentertaiment/TLS---The-Lensa-Smada/security/advisories/new
2. **Direct Email (Optional)**  
   If Private Vulnerability Reporting is unavailable, please contact the repository maintainer privately via the designated security email address *(replace this notice with an active maintainer security email before publishing)*.

### Required Information

To assist our team in promptly verifying and remediating the issue, please include the following details in your report:

- A concise summary of the vulnerability and its potential impact.
- The affected component, route, or endpoint (e.g., public frontend, CMS dashboard, `/api/v1/auth/*`, `/api/v1/admin/*`, or media upload pipeline).
- Clear, step-by-step instructions to reproduce the issue.
- Proof-of-concept (PoC) material, relevant HTTP request/response excerpts, or screenshots (please omit any sensitive personal data).
- An estimated severity rating (*Low*, *Medium*, *High*, or *Critical*), if applicable.

---

## Response Timeline

As a project maintained by the development team and Journalism Club of **SMA Negeri 2 Baubau**, we aim to adhere to the following response targets on a best-effort basis:

| Stage | Target Timeframe |
| :--- | :--- |
| Acknowledgment of receipt | Within 3 business days |
| Initial triage and validation | Within 7 business days |
| Remediation for Critical / High severity issues | As soon as practicable (target: 7–14 business days) |
| Remediation for Medium / Low severity issues | Scheduled in the next regular release cycle |

Once a fix is prepared and deployed, we will notify the reporter prior to any public disclosure or advisory release.

---

## Scope

### In Scope
- Production web application: `https://tlsmada.vercel.app`
- Frontend React/Vite application and journalist CMS (`src/`)
- Backend Fastify REST API (`backend/`, `/api/v1/*`, and the serverless entrypoint `api/index.mjs`)
- Authentication, signed session cookie management, and role-based access control (RBAC)
- Media upload and processing pipeline (`backend/src/modules/media/`)
- Routing and security header configuration (`vercel.json`)

### Out of Scope
- Vulnerabilities in third-party services (Vercel, Supabase/PostgreSQL, S3-compatible object storage providers, GitHub) that are not caused by this project's codebase — please report those directly to the respective provider.
- Denial of Service (DoS/DDoS), spam, or load/stress testing against production infrastructure.
- Aggressive automated scanning that degrades service availability.
- Social engineering, phishing, or physical security attacks targeting maintainers, editors, or school premises.
- Theoretical findings or automated scanner output without demonstrable security impact (e.g., non-exploitable informational header recommendations).

---

## Security Measures

The TLS codebase currently implements the following baseline security controls:

- **HTTP Security Headers:** `@fastify/helmet` on the API server, along with `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin` configured in `vercel.json`.
- **Strict CORS Policy:** Explicit origin allowlisting via `CORS_ALLOWED_ORIGINS` (plus verified Vercel deployment hosts when `VERCEL=1`).
- **Rate Limiting:** Global request throttling enforced via `@fastify/rate-limit`.
- **Authentication & Session Handling:** Password hashing via `bcryptjs`, signed session cookies managed by `@fastify/cookie` using `SESSION_SECRET`, and RBAC enforcement via `authGuard` on administrative routes.
- **Input Validation & Payload Limits:** Schema-based validation using `zod`, a `2 MB` JSON request body limit, and strict multipart upload constraints.
- **Media Upload Hardening:** Binary *magic bytes* verification (JPEG, PNG, WebP), explicit rejection of disguised SVG/XML payloads, and image re-encoding via `sharp` to strip potentially unsafe metadata.
- **Production Exposure Controls:** OpenAPI/Swagger documentation (`/docs`) is disabled when `NODE_ENV=production`.

---

## Responsible Disclosure (Safe Harbor)

We recognize and support good-faith security research. Provided that you:

- Do not access, modify, or delete data belonging to other users or the editorial team without explicit authorization;
- Do not degrade or disrupt the availability of production services;
- Do not publicly disclose vulnerability details until a remediation has been released and coordinated;

we will not pursue legal action against you for security research conducted within the scope of this policy.
