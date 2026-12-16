# Security Review Report

Security verification across `frontend/`, `backend/`, `api/`, `backend/supabase/migrations/`, hosting headers (`vercel.json`, `frontend/public/_headers`), and package dependencies. Real credentials and personal emails from earlier drafts have been replaced with placeholders.

---

## Summary of Findings

| Severity | Finding | File & Line | Status |
| --- | --- | --- | --- |
| **High** | Center Head could restore deleted users/courses/funders/placements without center ownership check | `backend/src/services/deletedService.js:77-94` | **Fixed** |
| **High** | `findEnrollmentDuplicate` returned full unmasked enrollment (`select('*')`) across centers | `backend/src/routes/enrollments.js:44-103` | **Fixed** |
| **High** | `findCandidateDuplicate` lacked role permission guard and Center Head center filter | `backend/src/routes/candidates.js:58-98` | **Fixed** |
| **High** | PostgREST `.or(...)` interpolated unvalidated `:id` param | `backend/src/routes/enrollments.js:211-249`, `trainings.js:201-235`, `placements.js:149-182`, `utils/validators.js:6-10` | **Fixed** |
| **High** | `BOOTSTRAP_ADMIN_EMAIL` could recreate Admin access after initial Admin deletion/deactivation | `backend/src/middleware/auth.js:59-88` | **Fixed** |
| **High** | SQL `ILIKE` email matching allowed wildcard `_`/`%` matching in user lookup/duplicate checks | `backend/src/middleware/auth.js:36-45`, `backend/src/routes/users.js:71-79, 130-140` | **Fixed** |
| **High** | Inactivity auto-logout timer reset when `warnOpen` changed in `useEffect` deps | `frontend/src/features/auth/InactivityModal.jsx:36-62` | **Fixed** |
| **High** | Raw Aadhaar and PAN returned in Skill Development and Education list/detail APIs; Trainer receives enrollment records | `backend/src/utils/crypto.js`, `scopeService.js`, `enrollments.js`, `education.js`, `importService.js`, `005_storage_and_encryption.sql` | **Fixed** (AES-256-GCM encryption + HMAC-SHA256 hashes + masking + audited `/sensitive` endpoints; run `005` + `backfill-encrypted-ids.mjs` to encrypt legacy rows) |
| **High** | Student passport photos stored as base64 in DB instead of private Supabase Storage with short-lived signed URLs | `backend/src/utils/photoStorage.js`, `backend/src/routes/education.js`, `005_storage_and_encryption.sql`, `EducationStudentDetailPage.jsx` | **Fixed** (private `student-photos` bucket, server `sharp` validation + 413x531 JPEG re-encode, 60s signed URLs; run `005` + `migrate-photos-to-storage.mjs` for legacy rows) |
| **High** | Direct Supabase PostgREST access via `VITE_SUPABASE_ANON_KEY` has overly permissive RLS (`activity_logs`, `placements_write`, `edu_admin`) | `backend/supabase/migrations/004_lock_direct_access.sql` | **Fixed** |
| **Medium** | `signOut()` did not clear local session state in `finally` if remote sign-out threw | `frontend/src/features/auth/AuthProvider.jsx:199-208` | **Fixed** |
| **Medium** | Missing server validation for `evidence_link` (`safeUrl`) and photo upload format/size (`PUT /:id/photo`) | `backend/src/routes/placements.js:28-32`, `backend/src/routes/education.js:491-497` | **Fixed** |
| **Medium** | Express global `5mb` JSON limit, wildcard CORS option, missing `trust proxy`, raw error messages, verbose `/api/health` | `backend/src/app.js:24-56`, `errorHandler.js:1-21`, `routes/health.js:6-17` | **Fixed** |
| **Medium** | `vercel.json` CSP omitted Supabase, Google OAuth, and Google avatar origins | `vercel.json:16-17` | **Fixed** |
| **Medium** | Express in-memory rate limiter is per-instance and does not sync across Vercel serverless instances | `backend/src/middleware/rateLimit.js`, `backend/src/app.js`, `backend/.env.example` | **Fixed** (pluggable Upstash Redis REST store when `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` are set; memory store fallback when unset) |
| **Medium** | `GET /api/users`, `GET /api/activity`, and `GET /api/education/duplicates` lack Admin/center guards | `backend/src/routes/users.js`, `activity.js`, `education.js`, `frontend/src/app/AppProviders.jsx` | **Fixed** |
| **Medium** | Legacy Skill write routes lack full parity with frontend max-length/pattern schemas across optional fields | `backend/src/utils/validators.js`, `candidates.js`, `batches.js`, `masters.js` | **Fixed** |
| **Medium** | Legacy `GET` duplicate endpoints accept phone/Aadhaar in query strings alongside `POST` endpoints; `morgan` default formats could log `req.url` query strings | `backend/src/routes/candidates.js`, `enrollments.js`, `education.js`, `backend/src/app.js` | **Fixed** |
| **Medium** | `activity_logs.record_name` stores candidate/student/user names | `backend/src/services/activityService.js`, backend routes | **Partly fixed** (new logs store `record_id` + changed field names only; existing historical rows preserved) |
| **Medium** | Frontend `EducationStudentDetailPage.jsx` photo sink & printable Aadhaar while "Show" is active | `frontend/src/features/education/EducationStudentDetailPage.jsx`, `CandidateDrawer.jsx`, `layout.css` | **Partly fixed** (printing always renders masked Aadhaar/PAN & clears on `beforeprint`/unmount; `handleDownloadPhoto` left as-is) |
| **Low** | `InactivityModal` not mounted on `/select-role`; fallback auth linking does not re-check `email_confirmed_at`; `generateId()` uses `Math.random()` | `frontend/src/app/App.jsx`, `backend/src/middleware/auth.js`, `backend/src/utils/format.js`, `frontend/src/hooks/useToast.js` | **Fixed** |

---

## Detailed Checklist Assessment (Items 1–10)

### 1. Authentication, Token Verification & Center/Batch Scoping
- **Verified**: Every `/api/*` endpoint except `/api`, `/api/health`, and `/api/public/stats` uses `requireAuth` (`backend/src/middleware/auth.js`), verifying the Supabase JWT via `supabase.auth.getUser(token)` and loading `role` and `center_id` from `public.users`.
- **Fixed**:
  - Restricted `restoreDeletedRecord()` in `backend/src/services/deletedService.js:77-94` so Center Heads can restore only center-owned records (`candidate`, `batch`, `enrollment`, `training`, `education_student`) within their own `center_id`, blocking cross-center or `user`/`admin` restores.
  - Added `isSafeId` validation (`backend/src/utils/validators.js`) before `.or(...)` queries in `enrollments.js`, `trainings.js`, and `placements.js`.
  - Restricted `GET /api/users` and `GET /api/activity` to Admin (`403` for other roles); added `GET /api/users/trainers` returning minimal `{ id, full_name, center_id }` within own center for Center Head (`403` for Trainer/Placement Officer), and scoped `AppProviders.jsx` startup fetches accordingly.
  - Restricted `/api/candidates/duplicate`, `/api/enrollments/duplicate`, and `/api/education/duplicates` to `POST` JSON bodies (`410` on legacy `GET`), returning `{ id, name }` for same-center hits and a generic non-identifying cross-center message (`"A record with this identifier already exists in another center"`) without name or center.

### 2. Google Sign-In & Bootstrap Admin
- **Verified**: Unknown emails receive HTTP `403` without auto-provisioning; `Inactive` accounts receive HTTP `403`.
- **Fixed**: `backend/src/middleware/auth.js` verifies confirmed email (`email_confirmed_at || confirmed_at`), performs strict lower-case email comparison (`byEmail.email.trim().toLowerCase() === email`), checks `SELECT id FROM users WHERE role = 'admin' LIMIT 1` before provisioning `BOOTSTRAP_ADMIN_EMAIL`, and escapes LIKE wildcards (`\`, `%`, `_`).

### 3. Sensitive Fields (Aadhaar, PAN, PII Exposure)
- **Fixed**:
  - Skill Development (`scopeService.js`, `enrollments.js`, `candidates.js`) and Education (`education.js`) list and detail APIs now return `aadhar`, `aadhaar_number`, and `pan` masked to the last 4 characters (`maskAadhar` / `maskPan`).
  - Trainers and Placement Officers (`hideSensitiveIds: true` in `backend/src/config/roles.js` and `frontend/src/config/roles.js`) never receive the `enrollments` object or any Aadhaar/PAN in `/api/candidates`, and receive HTTP `403` on `/api/enrollments*` (while non-PII `enrollment_no` remains attached for batch/training workflows).
  - Added audited `GET /api/enrollments/:id/sensitive` and `GET /api/education/:id/sensitive` (Admin and own-center Center Head only, rate-limited to 30 requests/minute per user via `sensitiveLimiter`), logging `"Viewed sensitive fields"` with `record_id` only.
  - Edit forms (`CandidateDrawer.jsx`, `EnrollmentPage.jsx`, `EducationStudentFormPage.jsx`) and 30-second "Show" toggles (`CandidateDrawer.jsx`, `EducationStudentDetailPage.jsx`) fetch full values via the `/sensitive` endpoints, re-mask after 30 seconds and on `beforeprint`/unmount, and render masked values in print CSS (`.print-only` / `.no-print` in `layout.css`). `PATCH`/`POST` enrollment and `PATCH` education ignore masked values so unchanged IDs preserve stored DB values.
  - New `activity_logs` writes (`backend/src/services/activityService.js`) store `record_id` in `record_name` and changed field names in `details` instead of personal names or values.
  - Application-level AES-256-GCM encryption (`backend/src/utils/crypto.js`) and HMAC-SHA256 digests (`ENCRYPTION_KEY`, `ENCRYPTION_KEY_VERSION`, `HASH_KEY`) encrypt Aadhaar and PAN into `aadhaar_enc`, `aadhaar_hash`, `pan_enc`, `pan_hash`, and `id_key_version` on writes and imports (`enrollments.js`, `education.js`, `importService.js`, `exec_import_chunk` in `005_storage_and_encryption.sql`), keeping plaintext fallback reads until `backend/scripts/backfill-encrypted-ids.mjs` runs. Duplicate checks query `aadhaar_hash` without decrypting.

### 4. Input Safety, Validation, Safe Links & CSV Export
- **Fixed**: Added `safeUrl` validation on `evidence_link` in `backend/src/routes/placements.js:28-32` and `isSafeId` route ID checks. Added `validateEntityPayload` in `backend/src/utils/validators.js` and applied it on `POST` and `PATCH` in `candidates.js`, `batches.js`, and `masters.js` (allowlisted fields, whitespace/control-char cleaning, max lengths, phone/pincode/email/date/status checks, unknown-field rejection).
- **Verified**: Frontend `validateServicePayload` (`frontend/src/utils/validators.js`) and `/api/imports/:module` (`importService.js`) enforce allowlists, sanitisation, length limits, and regex/range checks. `exportCSV` (`frontend/src/utils/csv.js`) neutralises formula injection (`=`, `+`, `-`, `@`, tab, CR) and omits photos. React renders user text as plain text (zero `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function`).
- **Low / Notes**: `EducationStudentDetailPage.jsx` `handleDownloadPhoto` fetches Blob data for cross-origin signed photo URLs or direct data URLs.

### 5. Express Hardening
- **Fixed**:
  - `app.set('trust proxy', 1)` in `backend/src/app.js:25` for Vercel proxy IPs.
  - Wildcard `'*'` removed from CORS origin validation (`backend/src/app.js:31`).
  - Default `express.json` lowered to `100kb`, with `2mb` scoped to `/api/imports` and `5mb` scoped to `/api/education` (`app.js:50-52`).
  - Added tiered rate limiters (`backend/src/middleware/rateLimit.js`).
  - Added correlation IDs (`X-Request-Id` / `requestId`) and sanitized error responses in `backend/src/middleware/errorHandler.js`.
  - Simplified `GET /api/health` (`backend/src/routes/health.js`) to return only `{ status: 'ok' }` or `{ status: 'error' }`.
  - Configured `morgan` (`backend/src/app.js`) to log `:method :path :status :response-time ms` so `req.query`, `req.body`, and `Authorization` headers are never logged.

### 6. Serverless Rate-Limiting Note (Vercel)
- **Fixed**: `backend/src/middleware/rateLimit.js` now uses a pluggable store: when `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set, `createUpstashRateStore` increments sliding window keys in Upstash Redis over REST so all Vercel Serverless instances share counters; when unset (local development), it falls back to `createMemoryRateStore`.

### 7. Supabase RLS, Keys & Photo Storage
- **Verified**: `exec_import_chunk` grants execute solely to `service_role`. `SUPABASE_SERVICE_ROLE_KEY` is never referenced in `frontend/`. Frontend uses `supabase.auth.*` only (zero direct `.from()`, `.rpc()`, `.storage`, or realtime table calls).
- **Fixed**:
  - `backend/supabase/migrations/004_lock_direct_access.sql` enables RLS on all `public` tables, drops all `anon`/`authenticated`/`public` policies dynamically, revokes all `public` table/sequence/function privileges (and `ALTER DEFAULT PRIVILEGES`), and revokes `EXECUTE` on `SECURITY DEFINER` functions from `anon`, `authenticated`, and `public`.
  - `backend/supabase/migrations/005_storage_and_encryption.sql` creates private bucket `student-photos`, adds `storage_path` to `education_student_photos`, and adds encrypted/hash columns (`aadhaar_enc`, `aadhaar_hash`, `pan_enc`, `pan_hash`, `id_key_version`).
  - `PUT /api/education/:id/photo` decodes uploads with `sharp` (`backend/src/utils/photoStorage.js`), verifies real JPEG/PNG/WebP type, max 2 MB, and `413 x 531` passport dimensions, strips metadata by re-encoding to JPEG, stores under a random `students/<uuid>.jpg` path, and serves 60-second signed URLs from `GET /api/education/:id/photo` and `GET /api/education/photos` (Admin and own-center Center Head only). One-off migration script: `backend/scripts/migrate-photos-to-storage.mjs`.

### 8. Frontend Security Controls
- **Fixed**: `InactivityModal` is mounted at top-level `App` (`frontend/src/app/App.jsx`) covering `/select-role` and all signed-in routes, using `warnOpenRef` so the 60-second auto-logout timer fires reliably after 15 minutes of idle time; `AuthProvider.jsx` clears local auth state in `finally` on sign-out. `generateId()` (`backend/src/utils/format.js`) and toast IDs (`frontend/src/hooks/useToast.js`) use `crypto.randomUUID()` with safe fallbacks.
- **Verified**: Only public `VITE_API_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` exist in `frontend/`. `AUTH_MODE === 'google'`; `DemoBanner` renders only when `AUTH_MODE === 'demo'`; zero PII in `localStorage`, URLs, page titles, or toast messages.

### 9. Hosting Security Headers (`vercel.json`)
- **Fixed**: Updated `vercel.json` `Content-Security-Policy` to permit `'self'`, `https://*.supabase.co`, `wss://*.supabase.co`, `https://accounts.google.com`, `https://lh3.googleusercontent.com`, `data:`, and `blob:` while keeping `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self), microphone=(), geolocation=()`, and `Strict-Transport-Security`. `frontend/public/_headers` was left untouched. Replace `https://*.supabase.co` with your exact `VITE_SUPABASE_URL` origin in production for maximum strictness.

### 10. Dependencies Inventory (Run `npm audit` Locally)
- **Root (`package.json`) & Backend (`backend/package.json`)**:
  - `@supabase/supabase-js`: `^2.49.1`
  - `express`: `^4.21.2` (4.x LTS branch; evaluate 4.x security patches or plan 5.x upgrade separately)
  - `helmet`: `^8.0.0`, `cors`: `^2.8.5`, `dotenv`: `^16.4.7`, `morgan`: `^1.10.0`, `sharp`: `^0.33.5` (run `npm install` at root and `backend/`)
- **Frontend (`frontend/package.json`)**:
  - `react`: `^18.3.1`, `react-dom`: `^18.3.1`, `react-router-dom`: `^7.18.7`
  - `@supabase/supabase-js`: `^2.49.1`
  - `papaparse`: `5.7.2` (pinned), `read-excel-file`: `9.3.27` (pinned; avoids SheetJS/`xlsx`)
  - Dev: `vite`: `^8.4.0`, `@vitejs/plugin-react`: `^6.0.0`

---

## Repository Readiness Notes

- Local untracked `.env` files (`frontend/.env`, `backend/.env`) exist on disk and are ignored by `.gitignore`. Never commit `.env` files, and rotate Supabase keys immediately if any `.env` values were ever pushed to git history or shared.
- Sample rows in `frontend/src/features/imports/configs.js` use reserved domains (`example.com`) and synthetic IDs/phones (`000000000001`, `ABCDE1234F`, `900000000x`). No exported CSVs, zip archives, backups, build output, or logs with personal data were found in the repository directories checked.
