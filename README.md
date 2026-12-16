<p align="center">
  <img src="docs/assets/nls-smart-logo.png" alt="NLS Smart Logo" height="84"/>
</p>

<h1 align="center">NLS Smart (Navjeevan Smart)</h1>

<p align="center">
  <strong>Learn · Skill · Empower</strong> — Role-based Management Information System for Skill Development and Education programmes.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite%208-687B43" alt="React 18 + Vite 8"/>
  <img src="https://img.shields.io/badge/Backend-Node.js%20%2B%20Express-283A27" alt="Node.js + Express"/>
  <img src="https://img.shields.io/badge/Database%20%26%20Auth-Supabase%20Postgres-3ECF8E" alt="Supabase"/>
  <img src="https://img.shields.io/badge/Hosting-Vercel-000000" alt="Vercel"/>
  <img src="https://img.shields.io/badge/License-Proprietary-D2A64A" alt="Proprietary"/>
</p>

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Roles and Permissions](#roles-and-permissions)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Importing Data](#importing-data)
- [Deployment on Vercel](#deployment-on-vercel)
- [Security Overview](#security-overview)
- [Scripts & Troubleshooting](#scripts--troubleshooting)
- [Documentation & Support](#documentation--support)

---

## Overview

**Navjeevan Smart (`NLS Smart`)** is a full-stack programme management platform supporting two complementary tracks in one unified workspace:

1. **Skill Development Programme**: Tracks youth candidates seamlessly from initial field mobilization through enrollment, training batch assessments, and post-placement retention follow-ups.
2. **Education Programme**: Manages school-level student profiles, family socio-economic background, cropped passport photographs, Pre-test vs. Post-test evaluations, and parent/guardian consent.

---

## Key Features

### Skill Development
- **Mobilization**: Capture outreach leads with source tracking, interest flag, pipeline Kanban view, and phone duplicate checks.
- **Enrollment**: One-step conversion for interested candidates with auto-generated enrollment numbers (`NJS-YYYY-NNNNN`), age/category calculation, Aadhaar/PAN format validation, and masking.
- **Training**: Batch creation and management alongside 3-stage assessment tracking (Pre, Mid, Post marks), automatic percentage/grade calculations, and certificate issuance.
- **Placement**: Employer, role, salary, evidence link (`http`/`https` validated), and 3-milestone retention follow-up tracking for completed trainees.

### Education
- **4-Step Guided Student Form**: Admission & Student, Contact & Family, Pre-Test Assessment, and Post-Test & Guardian Consent with draft auto-save.
- **Passport Photo Handling**: Browser crop/zoom tool with SVG rejection, 8000×8000 px max guard, and canvas re-encoding (strips EXIF location data).
- **Pre/Post Comparison**: Automated percentage improvement, grade shifts, and 6-skill rating deltas (`1–5` scale).
- **Guardian Consent Tracking**: Consent confirmation, date, staff attribution, and "Consent pending" surfacing in incomplete records.

### Platform
- **Role-Based Dashboards**: Tailored KPIs, charts, action checklists, and colour accents per role.
- **Bulk Import & Safe CSV Export**: 4-step `.csv`/`.xlsx` import wizard with 24-hour Undo, and formula-injection-safe CSV exports.
- **Soft Delete & 10-Second Undo**: Accidental deletes can be restored immediately via toast Undo or later by Admin in Setup.
- **Activity Audit Log**: Tracks actions across modules without storing personal contact/ID numbers in descriptions.
- **Google OAuth & Session Safety**: Pre-approved Google sign-in, first-login policy acceptance, 15-minute inactivity timeout, and cross-tab sign-out.
- **Responsive & Accessible UI**: Desktop sidebar/table views, mobile bottom navigation/cards, Light and Dark modes, and print-ready layouts.
- **Public Legal & Info Pages**: Branded landing page with About band & FAQ accordion, `/legal/terms`, `/legal/privacy`, `/legal/data-protection`, `/legal/cookies`, `/about`, `/contact`, and 404 page.

---

## Roles and Permissions

| Role | Skill Development Scope | Education Scope | Setup & Audit |
| --- | --- | --- | --- |
| **Admin** | Full access across all centers (Mobilization, Enrollment, Training, Placement) | Read-only overview and export across all centers | Full CRUD on Centers, Courses, Funders, Users; Deleted records restore/purge; Activity log |
| **Center Head** | Full CRUD for own center (Mobilization, Enrollment, Training, Batches; cannot edit marks) | Full CRUD, photo upload, and bulk import for own center | View-only reference access |
| **Trainer** | View assigned batches and edit Pre/Mid/Post marks for assigned batches only | No access | No access |
| **Placement Officer** | View completed trainees across centers; record/edit Placements & Follow-ups (Aadhaar/PAN hidden) | No access | No access |

---

## Architecture

```mermaid
flowchart LR
  User["Authorised Staff Browser"] -->|Google OAuth PKCE| Auth["Supabase Auth (Google Provider)"]
  User -->|HTTPS + CSP| Vercel["Vercel Frontend (React + Vite)"]
  User -->|REST + Bearer JWT| API["Express API (/api/* on Vercel Serverless)"]
  API -->|Verify JWT + Load Role| Auth
  API -->|Service Role + RBAC/Scope| DB["Supabase Postgres (RLS Enabled)"]
  DB -->|Photos Table / Storage| API
```

### Server-Side Role Enforcement
The browser never dictates roles or center boundaries. On every protected API request, `requireAuth` validates the Google OAuth Bearer JWT via Supabase Auth, looks up the active user row in `public.users` by `auth_user_id` or pre-registered `email`, attaches the database `role` and `center_id` to `req.user`, and enforces deny-by-default permissions on every route. Postgres Row-Level Security (RLS) provides defense-in-depth at the database layer.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 8, React Router DOM 7, CSS Tokens & Role Themes, `papaparse`, `read-excel-file` |
| **Backend** | Node.js (ESM), Express 4, Helmet, CORS, Morgan, custom IP/batch rate limiting |
| **Database & Auth** | Supabase PostgreSQL with RLS & PL/pgSQL RPCs, Supabase Auth (Google OAuth PKCE) |
| **Hosting & CI** | Vercel Serverless (`/api/index.js` + static `frontend/dist`), GitHub Actions CI, Dependabot |

---

## Project Structure

```text
navjeevan-smart-ui/
├── api/
│   └── index.js                         # Vercel Serverless entry exporting Express app
├── backend/
│   ├── src/
│   │   ├── app.js                       # Express app, Helmet, CORS, rate limiters, routes
│   │   ├── server.js                    # Local Node server entrypoint
│   │   ├── config/                      # env.js, roles.js, supabase.js
│   │   ├── middleware/                  # auth.js, rateLimit.js, errorHandler.js
│   │   ├── routes/                      # REST endpoints (auth, me, candidates, education, imports, etc.)
│   │   ├── services/                    # scopeService, importService, activityService, deletedService
│   │   └── utils/                       # validators, importNormalizer, calculations, education, format
│   ├── supabase/
│   │   └── migrations/
│   │       ├── 001_init_schema.sql      # Core tables, indexes, RLS helper functions & policies
│   │       ├── 002_import_batches.sql   # import_batches table, RLS, batch FKs, exec_import_chunk RPC
│   │       └── 003_terms_consent.sql    # users policy acceptance + education guardian consent columns
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   └── README.md
├── frontend/
│   ├── public/                          # nls-smart-logo.png, _headers, manifest.webmanifest, robots.txt
│   ├── src/
│   │   ├── app/                         # App.jsx, AppProviders.jsx, routes.jsx, ProtectedRoute.jsx
│   │   ├── components/                  # ui/, data/, forms/, charts/
│   │   ├── config/                      # organization.js, brand.js, roles.js, constants.js
│   │   ├── content/legal/               # Translatable legal, about, contact, and FAQ content files
│   │   ├── features/                    # auth, mobilization, enrollment, training, placement, setup, education, imports
│   │   ├── pages/                       # landing/LandingPage.jsx, public/* (legal, about, contact, 404)
│   │   ├── services/                    # apiClient.js, supabase.js, module API wrappers
│   │   ├── styles/                      # tokens.css, role-theme.css, base.css, layout.css, components.css, effects.css
│   │   └── utils/                       # validators.js, csv.js, dates.js, education.js, calculations.js
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   └── README.md
├── docs/
│   ├── BRANDING.md
│   ├── IMPORT.md
│   ├── SECURITY.md
│   └── SECURITY_REVIEW.md
├── .github/
│   ├── dependabot.yml
│   ├── pull_request_template.md
│   └── workflows/ci.yml
├── .gitignore
├── LICENSE.md
├── SECURITY.md
├── package.json
├── vercel.json
└── README.md
```

---

## Getting Started

### Prerequisites
- Node.js 20 LTS and npm
- A [Supabase](https://supabase.com) project
- Google OAuth Client ID and Client Secret (for Supabase Authentication)

### 1. Set Up Supabase (Migrations & Google Auth)
1. Open the **Supabase SQL Editor** and execute the migrations in strict numerical order:
   1. [`backend/supabase/migrations/001_init_schema.sql`](backend/supabase/migrations/001_init_schema.sql)
   2. [`backend/supabase/migrations/002_import_batches.sql`](backend/supabase/migrations/002_import_batches.sql)
   3. [`backend/supabase/migrations/003_terms_consent.sql`](backend/supabase/migrations/003_terms_consent.sql)
2. Go to **Authentication -> Providers -> Google**, enable the provider, and enter your Google OAuth Client ID and Client Secret.
3. Go to **Authentication -> URL Configuration**, set **Site URL** to `http://localhost:5173` (or your Vercel domain in production), and add `http://localhost:5173` and `http://localhost:5173/**` to **Redirect URLs**.

### 2. Configure and Run Backend
```bash
cd backend
cp .env.example .env
# Edit .env with SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, CORS_ORIGIN, and BOOTSTRAP_ADMIN_EMAIL
npm install
npm run dev
```
The API listens at `http://localhost:4000` (`GET /api/health` returns `{"status":"ok"}`).

### 3. Configure and Run Frontend
```bash
cd frontend
cp .env.example .env
# Edit .env with VITE_API_URL, VITE_SUPABASE_URL, and VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```
Open `http://localhost:5173` in Chrome or Safari.

### Environment Variables

| Variable | Where Used | Example Placeholder | Visibility |
| --- | --- | --- | --- |
| `PORT` | Backend | `4000` | Server config |
| `CORS_ORIGIN` | Backend | `http://localhost:5173,https://your-app.vercel.app` | Server config |
| `SUPABASE_URL` | Backend | `YOUR_SUPABASE_URL` | Server config |
| `SUPABASE_SERVICE_ROLE_KEY` | Backend | `your-supabase-service-role-key` | **Secret (server only)** |
| `BOOTSTRAP_ADMIN_EMAIL` | Backend | `admin@example.org` | Server config (one-time first admin) |
| `VITE_API_URL` | Frontend | `/api` (prod) or `http://localhost:4000/api` (dev) | Public (`VITE_`) |
| `VITE_SUPABASE_URL` | Frontend | `YOUR_SUPABASE_URL` | Public (`VITE_`) |
| `VITE_SUPABASE_ANON_KEY` | Frontend | `your-supabase-anon-key` | Public (`VITE_`) |

### First Login & Initial Setup
1. Sign in via **Continue with Google** using the Google account matching `BOOTSTRAP_ADMIN_EMAIL`. This works **once** when `public.users` has zero admins.
2. Accept the Terms and Conditions and Privacy Policy modal on first login.
3. Under **Setup**, create your **Centers**, **Courses**, **Funders**, and pre-register staff under **Users and roles** (using their Google emails).
4. Try your first bulk upload by clicking **Import** in Mobilization or Setup, downloading the CSV template, and running a dry run + commit.

---

## Importing Data

- **Supported Modules**: Mobilization (`admin`, `head`), Enrollment (`admin`, `head`), Training (`admin`, `head`, `trainer`), Placement (`admin`, `placement`), Setup Masters (`admin` — Centers, Courses, Funders, Users), and Education Students (`head` only, requiring guardian consent).
- **Templates & Limits**: Every module exports a CSV template + field guide generated directly from form schemas. Limits: `.csv`/`.xlsx` (first sheet only, no macros), **2 MB** max, **50 columns**, **500 rows** (**100 rows** for Users), and **5 imports per user per 10 minutes**.
- **Undo**: Newly created records from an import batch can be soft-deleted together for **24 hours** via **Undo this import**.

See [`docs/IMPORT.md`](docs/IMPORT.md) for the complete guide.

---

## Deployment on Vercel

1. Push the repository to GitHub (never commit `.env` files).
2. Import the repository in **Vercel** with Root Directory `.` (so [`vercel.json`](vercel.json) builds `frontend/dist` and deploys [`api/index.js`](api/index.js)).
3. Configure the Environment Variables in Vercel Project Settings (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `BOOTSTRAP_ADMIN_EMAIL`, `CORS_ORIGIN`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_API_URL=/api`).
4. Update `frontend/src/config/organization.js` placeholders, `frontend/index.html` canonical URL, and deploy.

### Post-Deploy Checklist
- [ ] Add `https://your-app.vercel.app` and `https://your-app.vercel.app/**` to **Supabase -> Authentication -> Redirect URLs** and update **Site URL**.
- [ ] Verify `CORS_ORIGIN` includes `https://your-app.vercel.app` (no `*` wildcard).
- [ ] Confirm security headers (`X-Frame-Options`, `CSP`, `HSTS`, `Permissions-Policy`) are active from `vercel.json`.
- [ ] Review Vercel Deployment Protection / rate-limiting settings and verify `/api/health` returns `{"status":"ok"}`.
- [ ] Remove or lock down `BOOTSTRAP_ADMIN_EMAIL` once the first Admin is verified.

---

## Security Overview

NLS Smart applies defense-in-depth across frontend and backend: verified Google OAuth JWTs, server-resolved role and center permissions, Supabase Postgres Row-Level Security, masked Aadhaar/PAN displays, EXIF-stripped student photos, formula-injection-safe CSV exports, 15-minute inactivity auto-sign-out, and strict HTTP security headers.

- Private vulnerability reporting rules: [`SECURITY.md`](SECURITY.md)
- Frontend hardening & backend controls: [`docs/SECURITY.md`](docs/SECURITY.md)
- Detailed security review & open items: [`docs/SECURITY_REVIEW.md`](docs/SECURITY_REVIEW.md)

---

## Scripts & Troubleshooting

### Workspace Scripts
- `npm run dev:backend` — Start Express API in watch mode (`PORT=4000`)
- `npm run dev:frontend` — Start Vite dev server (`http://localhost:5173`)
- `npm run build` — Install frontend dependencies and build `frontend/dist`

### Troubleshooting

| Issue | Likely Cause | Resolution |
| --- | --- | --- |
| Google Sign-In redirects to wrong URL | Missing redirect URL in Supabase | Add `https://your-app.vercel.app/**` (or `http://localhost:5173/**`) in Supabase URL Configuration and set Site URL |
| `401` / `403` on `/api/*` | Token expired, missing user row, or Inactive user | Sign out and back in; verify Admin added the Google email as `Active` in Setup -> Users |
| CORS error in browser console | Frontend origin not in `CORS_ORIGIN` | Add exact origin URL (no trailing slash, no `*`) to `backend/.env` or Vercel env |
| Blocked sign-in for unknown Google email | Closed invite-only roster | An Admin must pre-register the user email before their first sign-in |
| SQL error during import or consent | Migrations skipped or run out of order | Run `001_init_schema.sql`, then `002_import_batches.sql`, then `003_terms_consent.sql` |

---

## Documentation & Support

- **Documentation**:
  - [`docs/BRANDING.md`](docs/BRANDING.md) — Brand tokens, logo usage, role colours, typography
  - [`docs/IMPORT.md`](docs/IMPORT.md) — Bulk import rules, templates, limits, and Undo
  - [`docs/SECURITY.md`](docs/SECURITY.md) — Frontend hardening and backend checklist
  - [`docs/SECURITY_REVIEW.md`](docs/SECURITY_REVIEW.md) — Findings ledger and dependency review
- **Contributing**: Branch off `main` with descriptive names (e.g. `feat/...`, `fix/...`), complete [`.github/pull_request_template.md`](.github/pull_request_template.md), and ensure CI passes before review.
- **License**: Proprietary — see [`LICENSE.md`](LICENSE.md).
- **Support**: Contact `support@example.org` (configure actual organisation contacts in [`frontend/src/config/organization.js`](frontend/src/config/organization.js)).
