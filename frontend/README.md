# Navjeevan Smart – Skilling Programme MIS (Frontend)

React + Vite frontend for the Navjeevan Smart skilling programme MIS, featuring role-based workspaces (Admin, Center Head, Trainer, Placement Officer), sample data stored in `localStorage`, and a backend-ready service layer.

## Run
```bash
npm install
npm run dev
npm run build
```

## Project Structure
```text
src/
  app/          App.jsx, routes.jsx, AppProviders.jsx, ProtectedRoute.jsx
  config/       roles.js (permissions + sidebar menu), constants.js, theme.js
  services/     single data layer (candidates, enrollments, trainings, placements, batches, masters, mockDb)
  features/     dashboard, mobilization, enrollment, training, placement, candidates, setup
                each has: *Page.jsx, components/, fields.js, columns.js, hooks.js
  components/
    ui/         Button, Badge, Card, Modal, Sheet, Drawer, Toast, EmptyState, FollowUpChips, Icon, Avatar, Who, Steps, Count, Page
    data/       DataTable, Toolbar, SearchInput, Pagination
    forms/      FormField, FormSection, FormSheet
    charts/     ProgressBar, BarChart, Donut
  hooks/        useRole, useDebounce, useToast
  utils/        dates.js, calculations.js, validators.js, format.js, csv.js
  styles/       tokens.css, base.css, components.css, layout.css
  pages/landing/ LandingPage.jsx
```

## Service Contract
All data reads and writes go through `src/services/`. No component reads or writes `localStorage` or mock arrays directly.

Each entity service (`candidates.js`, `enrollments.js`, `trainings.js`, `placements.js`, `batches.js`, `masters.js`) exposes `async` methods returning `{ data, error }`:
- `list(filters)`
- `get(id, user)`
- `create(payload, user)`
- `update(id, payload, user)`
- `remove(id, user)`

Role scoping lives in `scopeForUser(user)` inside `src/services/mockDb.js`:
- **Admin**: all centers and records.
- **Center Head**: records for their assigned `center_id`.
- **Trainer**: only their own batches and assigned students.
- **Placement Officer**: completed-training students and placement records; Aadhar, PAN, and address are never returned.

Stage rules and auto-calculations (`age`, `age_category`, `enrollment_no`, `total_marks`, `percentage`, `grade`, `start_month`, `end_month`, `joining_month`) are computed via `src/utils/calculations.js` and applied inside the services.

## Connecting the Backend
Only files inside `src/services/` need to change when connecting a real backend (such as Supabase or a REST/GraphQL API):
1. Replace `readDb` / `writeDb` calls in `services/candidates.js`, `enrollments.js`, `trainings.js`, `placements.js`, `batches.js`, and `masters.js` with API or Supabase queries against the corresponding snake_case tables (`centers`, `courses`, `funders`, `profiles`, `batches`, `candidates`, `enrollments`, `trainings`, `placements`).
2. Keep the `{ data, error }` return contract so all feature hooks (`useMobilization`, `useEnrollment`, `useTraining`, `usePlacement`, `useDashboard`, `useSetup`) and UI components work without modification.
3. Move `scopeForUser(user)` and stage validation rules to database RLS policies / server endpoints while keeping client-side form validation in `utils/validators.js`.

## Education module and sign-in
- **Sign-in & role selection**:
  - `/signin` (`SignInPage`) — Google sign-in entry point (`AUTH_MODE = 'demo'` stores a mock session in `sessionStorage`; backend: replace `AUTH_MODE='demo'` with Google OAuth via `supabase.auth.signInWithOAuth({ provider: 'google' })`).
  - `/select-role?programme=skill|education` (`SelectRolePage`) — role picker after sign-in, filtered by programme (`?role=` deep-links skip this step).
- **Education routes** (`/education/*`, guarded for Admin and Center Head; Trainer and Placement Officer are redirected to `/app`):
  - `/education` — Education Dashboard
  - `/education/students` — Students list
  - `/education/students/new` — Add Student (Center Head only; Admin redirects to `/education/students`)
  - `/education/students/:id` — Student profile
  - `/education/students/:id/edit` — Edit Student (Center Head only; Admin redirects to `/education/students`)
- **Education permissions** (`PERMISSIONS[role].education` in `src/config/roles.js`):
  - **Admin**: view all centers, filter, and export; cannot create, edit, or delete student records.
  - **Center Head**: create, edit, delete, and export student records for their own center.
  - **Trainer & Placement Officer**: no access to the Education module.
