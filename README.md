# NLS-Smart (Navjeevan Smart)

Navjeevan Smart tracks every candidate across mobilization, enrollment, training, and placement with role-based dashboards, alongside an Education student assessment module.

## Architecture

- **Frontend (`frontend/`)**: React 18 + Vite 8 + React Router + `@supabase/supabase-js` (Google OAuth PKCE).
- **Backend (`backend/`)**: Node.js + Express REST API (`/api/*`) backed by **Supabase Postgres** with Row-Level Security (RLS) and server-side RBAC enforcement.
- **Vercel Serverless (`api/index.js` + `vercel.json`)**: Hosts both the built frontend (`frontend/dist`) and Express API (`/api/*`) on the same origin.
- **Auth**: Supabase Google OAuth (`signInWithOAuth({ provider: 'google' })`) with role and center lookup in `public.users`.

## Local Development

### 1. Set up Supabase (Postgres + Google OAuth)

1. Create a project in [Supabase](https://supabase.com).
2. Open **SQL Editor** and run [`backend/supabase/migrations/001_init_schema.sql`](backend/supabase/migrations/001_init_schema.sql).
3. In **Authentication -> Providers -> Google**, enable Google OAuth and configure your Google Client ID/Secret.
4. In **Authentication -> URL Configuration**, add `http://localhost:5173` and `http://localhost:5173/**` to Redirect URLs.

### 2. Configure & Run Backend

```bash
cd backend
cp .env.example .env
# Fill in SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and BOOTSTRAP_ADMIN_EMAIL (your Google email)
npm install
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

Open `http://localhost:5173` and sign in with the Google account matching `BOOTSTRAP_ADMIN_EMAIL`, then create your Centers, Courses, Funders, and Users under **Setup**.

## Deploy on Vercel

1. Push the repository to GitHub.
2. Import the repository in **Vercel** (leave Root Directory as `.` so `vercel.json` builds `frontend/` and deploys `api/index.js`).
3. Add these **Environment Variables** in Vercel Project Settings:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `BOOTSTRAP_ADMIN_EMAIL`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_API_URL` = `/api`
4. Deploy, then add your Vercel URL (`https://your-app.vercel.app` and `https://your-app.vercel.app/**`) to **Supabase -> Authentication -> URL Configuration -> Redirect URLs** (and update **Site URL** to your Vercel domain).
