# NLS-Smart (Navjeevan Smart)

Navjeevan Smart tracks every candidate across mobilization, enrollment, training, and placement with role-based dashboards, alongside an Education student assessment module.

## Architecture

- **Frontend (`frontend/`)**: React 18 + Vite 8 + React Router + `@supabase/supabase-js` (Google OAuth PKCE).
- **Backend (`backend/`)**: Node.js + Express REST API (`/api/*`) backed by **Supabase Postgres** with Row-Level Security (RLS) and server-side RBAC enforcement.
- **Auth**: Supabase Google OAuth (`signInWithOAuth({ provider: 'google' })`) with role and center lookup in `public.users`.

## Quick Start

### 1. Set up Supabase (Postgres + Google OAuth)

1. Create a project in [Supabase](https://supabase.com).
2. Open **SQL Editor** and run [`backend/supabase/migrations/001_init_schema.sql`](backend/supabase/migrations/001_init_schema.sql).
3. In **Authentication -> Providers -> Google**, enable Google OAuth and configure your Google Client ID/Secret and redirect URL (`http://localhost:5173`).
4. In **Authentication -> URL Configuration**, add `http://localhost:5173` (and `http://localhost:5173/#/signin`) to Redirect URLs.

### 2. Configure & Run Backend

```bash
cd backend
cp .env.example .env
# Fill in SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and BOOTSTRAP_ADMIN_EMAIL (your Google email)
npm install
npm run seed
npm run dev
```

The API starts at `http://localhost:4000` (`GET /api/health`).

### 3. Configure & Run Frontend

```bash
cd frontend
cp .env.example .env
# Fill in VITE_API_URL=http://localhost:4000/api, VITE_SUPABASE_URL, and VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

Open `http://localhost:5173` and sign in with the Google account matching `BOOTSTRAP_ADMIN_EMAIL` (or any user email added in **Setup -> Users and roles**).
