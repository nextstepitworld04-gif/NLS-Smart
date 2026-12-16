-- Additive migration for Terms & Privacy acceptance and Education guardian consent.
-- Existing migrations (001_init_schema.sql, 002_import_batches.sql) are left untouched.

-- 1. Track policy acceptance on authorised staff accounts (updated via POST /api/me/accept-terms)
alter table public.users
  add column if not exists accepted_terms_version text,
  add column if not exists accepted_terms_at timestamptz;

-- 2. Track guardian consent on Education student records
alter table public.education_students
  add column if not exists guardian_consent_given boolean not null default false,
  add column if not exists guardian_consent_date date,
  add column if not exists consent_recorded_by text;

create index if not exists idx_edu_guardian_consent_pending
  on public.education_students (center_id)
  where deleted_at is null and guardian_consent_given = false;
