# Security Architecture & Hardening

## XSS Audit Note

No occurrences of `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, or string-based `setTimeout` exist in the frontend codebase; all user-entered text is rendered as plain text via React.

## What Is Protected Now (Frontend Hardening)

- **Demo-mode guard**: `DemoBanner` displays a persistent, non-dismissible warning whenever `AUTH_MODE === 'demo'` and hides automatically when `AUTH_MODE === 'google'`.
- **Secrets hygiene**: `.env` and `.env.*` (except `.env.example`) are ignored in `.gitignore`; `.env.example` files contain placeholders only with warnings against exposing `service_role` keys, client secrets, or private keys in frontend code.
- **Safe links & XSS protection**:
  - `safeUrl(value)` in `frontend/src/utils/validators.js` accepts only `http:` and `https:` URLs (rejecting `javascript:`, `data:`, `vbscript:`, etc.) and is applied to placement `evidence_link` validation and rendering.
  - External `target="_blank"` links include `rel="noopener noreferrer"`.
  - `tel:` and WhatsApp links strip phone inputs to digits only (`digitsOnly`).
- **Input validation, sanitisation, and allowlisting**:
  - Shared `validateServicePayload` and `sanitizeText` in `frontend/src/utils/validators.js` trim whitespace, collapse repeated spaces, strip control characters, enforce per-field max lengths, validate strict patterns (phone, Aadhaar, PAN, pincode, marks ranges, dates, URLs), and reject unexpected extra fields inside all frontend service `create` and `update` calls.
- **CSV export safety**: `exportCSV` in `frontend/src/utils/csv.js` neutralises spreadsheet formula injection (prefixing cells starting with `=`, `+`, `-`, `@`, tab, or carriage return with `'`), omits photo fields, masks Aadhaar/PAN values, and revokes created object URLs.
- **Personal data handling**:
  - Aadhaar and PAN are masked to the last 4 characters by default in profiles and exports; profile "Show" toggles automatically re-mask after 30 seconds.
  - Duplicate lookups use `POST` request bodies so phone and Aadhaar values are not placed in URLs or query strings.
  - Toast notifications and backend education activity log details avoid embedding personal names, phone numbers, Aadhaar, PAN, or addresses.
  - Signing out clears the session and resets all in-memory candidate, student, photo, and user state.
  - Passport photo uploads reject SVG files and undecodable files, enforce `8000 x 8000` px maximum source dimensions, re-encode via `<canvas>` (stripping EXIF metadata), and revoke object URLs after use and on unmount.
- **Session safety**:
  - 15-minute inactivity timeout (`INACTIVITY_TIMEOUT_MS`) displays a 60-second warning dialog (`INACTIVITY_WARNING_MS`) before automatic sign-out.
  - Signing out in one tab propagates across all open tabs via `BroadcastChannel` and `localStorage` `storage` events.
  - Route guards, navigation menus, and `EMPTY_PROFILE` are deny-by-default.
  - `PERMISSIONS` in `frontend/src/config/roles.js` is explicitly marked as UI-only.
- **Hosting security headers**: `frontend/public/_headers` and `vercel.json` configure `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`, and `Content-Security-Policy` (note: add Supabase and Google sign-in origins to `connect-src` and `form-action` when deploying with those backends). `frontend/index.html` includes `<meta name="referrer" content="strict-origin-when-cross-origin"/>`.
- **Error handling**: Top-level `ErrorBoundary` displays a generic message without stack traces or internal details, and `apiClient.js` / backend 5xx responses avoid exposing technical error details to users.

## Backend Storage, Encryption & Shared Rate Limiting

- **Private student photo storage (`student-photos`)**: Education student photos uploaded to `PUT /api/education/:id/photo` are decoded server-side with `sharp`, verified as real JPEG, PNG, or WebP images matching `413 x 531` passport dimensions and <= 2 MB, re-encoded to JPEG with metadata stripped, and stored under random paths in the private `student-photos` Supabase Storage bucket. `GET /api/education/:id/photo` and `GET /api/education/photos` authorize Admin or own-center Center Head and issue 60-second signed URLs (no public URLs).
- **Field-level encryption & HMAC duplicate hashes**: Server writes for `enrollments` and `education_students` (routes and imports) encrypt Aadhaar and PAN values using AES-256-GCM (`ENCRYPTION_KEY`, with stored `id_key_version`) and store HMAC-SHA256 digests (`HASH_KEY`) in `aadhaar_hash` / `pan_hash` so duplicate lookups work without decrypting. Reads fall back to legacy plaintext columns only until the backfill script is run.
- **Shared serverless rate limiter**: `backend/src/middleware/rateLimit.js` uses a pluggable rate-limit store backed by Upstash Redis REST (`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`) when configured for multi-instance production deployments (Vercel Serverless), and falls back to an in-memory store only when those variables are unset in local development.

## What Is Demo-Only

- The `AUTH_MODE === 'demo'` guard banner is for browser-only demo builds; in this repository `AUTH_MODE` is `'google'` and the browser role switcher and demo Reset button are already removed.
- All frontend permission checks (`PERMISSIONS`, route guards, and field validation) are UX controls only and cannot substitute for backend enforcement.

## Backend Must Do

Even with frontend hardening, the backend and database must enforce all security controls:

1. **Row-Level Security (RLS) on every table**: Enable and enforce Supabase Postgres RLS policies for all Skill Development and Education tables scoped by user role and center.
2. **Server-side role checks**: Enforce role and center permissions on every API route and action; never trust roles or user IDs sent by the browser.
3. **Google sign-in restricted to pre-approved users**: Allow access only to active accounts explicitly provisioned in `public.users` (and verify email/JWT server-side).
4. **Private photo storage with signed links**: Move student passport photos out of inline base64 DB columns into private object storage buckets served only via short-lived, role-authorized signed URLs.
5. **Encryption for Aadhaar and PAN**: Encrypt Aadhaar and PAN numbers at rest using application/KMS encryption or database encryption, and return masked values by default when full values are not needed.
6. **Rate limiting and bot protection on sign-in**: Apply rate limiting and anti-abuse controls on authentication, duplicate-check, and API endpoints.
7. **Admin multi-factor authentication (MFA)**: Require MFA for Administrator accounts before allowing access to Setup, user management, deleted records, or bulk exports.
8. **Server-side activity log**: Write tamper-resistant audit logs on the server recording actor ID, action, record ID, and changed field names without logging sensitive PII values.
9. **Backups**: Configure automated encrypted backups with tested point-in-time recovery and strict access controls.
10. **Consent and data-protection requirements for student records**: Obtain and record informed consent (and guardian consent for minors in the Education module), enforce data retention/deletion policies, and restrict exports according to institutional privacy policies.
