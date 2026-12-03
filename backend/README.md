# Navjeevan Smart Backend

Node.js + Express REST API backed by Supabase Postgres (with RLS) and Supabase Google OAuth JWT verification.

## Endpoints

- `GET /api/health` — Database connectivity check
- `GET /api/auth/me` — Verify Supabase Bearer JWT and return DB user profile & role
- `GET/POST/PATCH/DELETE /api/candidates` (+ `/duplicate`, `/:id/restore`)
- `GET/POST/PATCH/DELETE /api/enrollments` (+ `/duplicate`, `/:id/restore`)
- `GET/POST/PATCH/DELETE /api/trainings` (+ `/:id/restore`)
- `GET/POST/PATCH/DELETE /api/placements` (+ `/:id/restore`)
- `GET/POST/PATCH/DELETE /api/batches` (+ `/:id/restore`)
- `GET/POST/PATCH/DELETE /api/masters` & `/api/masters/:table` (`centers`, `courses`, `funders`, `trainers`)
- `GET/POST/PATCH/DELETE /api/users` (+ `/:id/restore`)
- `GET /api/activity`
- `GET /api/deleted`, `POST /api/deleted/:recordType/:id/restore`, `DELETE /api/deleted/:recordType/:id`
- `GET/POST/PATCH/DELETE /api/education` (+ `/next-sr`, `/duplicates`, `/deleted`, `/:id/restore`, `/:id/purge`, `GET/PUT /:id/photo`)
- `POST /api/admin/reset-demo` — Admin-only reset to sample dataset

## Environment Variables (`backend/.env`)

See `.env.example`. Set `BOOTSTRAP_ADMIN_EMAIL` to your own Google email before signing in for the first time so you are automatically provisioned as `admin`.
