# Security Policy

## Reporting a Vulnerability

Please report security vulnerabilities or suspected personal data exposure **privately** rather than opening a public issue or discussion.

- **Security Contact**: `support@example.org` (replace with the organisation address in `frontend/src/config/organization.js`)
- **Privacy / Grievance Contact**: `grievance@example.org`

### What to Include Privately
- Description of the affected route, component, or configuration
- Minimal steps to reproduce safely
- Any HTTP status code or `requestId` reference returned by the API

### What Not to Post Publicly
- Never post screenshots, logs, CSV exports, or sample payloads containing candidate or student personal data (names, phone numbers, Aadhaar, PAN, addresses, photos)
- Never post API keys, Supabase `service_role` tokens, OAuth client secrets, JWTs, or `.env` contents
- Never publish proof-of-concept exploit instructions before remediation is verified

## Scope

This repository powers the NLS Smart (Navjeevan Smart) Skill Development and Education Management Information System. Please review [`docs/SECURITY.md`](docs/SECURITY.md) and [`docs/SECURITY_REVIEW.md`](docs/SECURITY_REVIEW.md) for current controls and documented security boundaries.
