-- Navjeevan Smart (NLS-Smart) Supabase Postgres Schema & Row-Level Security
-- Run in Supabase SQL Editor or via Supabase CLI migrations.

create extension if not exists pgcrypto;

-- =========================================================
-- 1. MASTER TABLES
-- =========================================================

create table if not exists public.centers (
  id text primary key default ('id' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 9)),
  name text not null,
  code text,
  address text not null,
  city text,
  district text,
  state text,
  pincode text,
  phone text,
  email text,
  center_head_id text,
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by text
);

create table if not exists public.courses (
  id text primary key default ('id' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 9)),
  name text not null,
  code text,
  duration integer,
  description text,
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by text
);

create table if not exists public.funders (
  id text primary key default ('id' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 9)),
  name text not null,
  contact_person text,
  phone text,
  email text,
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by text
);

create table if not exists public.users (
  id text primary key default ('id' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 9)),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  full_name text not null,
  email text,
  phone text,
  role text not null check (role in ('admin', 'head', 'trainer', 'placement')),
  center_id text references public.centers(id) on delete set null,
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by text
);

create unique index if not exists idx_users_email_active_unique
  on public.users (lower(email))
  where email is not null and deleted_at is null;

-- =========================================================
-- 2. SKILL DEVELOPMENT TABLES
-- =========================================================

create table if not exists public.batches (
  id text primary key default ('id' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 9)),
  batch_no text not null,
  course_id text not null references public.courses(id),
  center_id text not null references public.centers(id),
  trainer_id text references public.users(id) on delete set null,
  start_date date,
  end_date date,
  start_month text,
  end_month text,
  status text not null default 'Planned' check (status in ('Planned', 'Running', 'Completed')),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by text
);

create table if not exists public.candidates (
  id text primary key default ('id' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 9)),
  center_id text not null references public.centers(id),
  mobilization_date date,
  name text not null,
  phone text not null,
  whatsapp text,
  category text,
  qualification text,
  location text,
  remarks text,
  interest_type text,
  course_interest text,
  source text,
  referred_by text,
  interested_join text,
  remark2 text,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by text,
  cascade_group text
);

create table if not exists public.enrollments (
  id text primary key default ('id' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 9)),
  candidate_id text not null references public.candidates(id) on delete cascade,
  enrollment_no text not null,
  funder_id text references public.funders(id) on delete set null,
  gender text,
  address text not null,
  location text,
  phone text,
  whatsapp text,
  email text,
  aadhar text not null,
  pan text,
  qualification text,
  specialization text,
  dob date not null,
  age integer,
  age_category text,
  annual_income numeric,
  guardian_occupation text,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by text,
  cascade_group text
);

create unique index if not exists idx_enrollments_candidate_active_unique
  on public.enrollments (candidate_id)
  where deleted_at is null;

create unique index if not exists idx_enrollments_no_active_unique
  on public.enrollments (enrollment_no)
  where deleted_at is null;

create table if not exists public.trainings (
  id text primary key default ('id' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 9)),
  candidate_id text not null references public.candidates(id) on delete cascade,
  batch_id text references public.batches(id) on delete set null,
  status text not null default 'Ongoing' check (status in ('Ongoing', 'Completed', 'Dropped')),
  drop_reason text,
  pre_marks numeric,
  mid_marks numeric,
  post_marks numeric,
  total_marks numeric,
  percentage numeric,
  grade text,
  certificate text default 'No' check (certificate in ('Yes', 'No')),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by text,
  cascade_group text
);

create unique index if not exists idx_trainings_candidate_active_unique
  on public.trainings (candidate_id)
  where deleted_at is null;

create table if not exists public.placements (
  id text primary key default ('id' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 9)),
  candidate_id text not null references public.candidates(id) on delete cascade,
  status text not null default 'Placed' check (status in ('Pending', 'Placed', 'Not Placed')),
  company text,
  designation text,
  joining_date date,
  joining_month text,
  salary numeric,
  fu1_date date,
  fu1_remarks text,
  fu2_date date,
  fu2_remarks text,
  fu3_date date,
  fu3_remarks text,
  evidence_proof text,
  evidence_link text,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by text,
  cascade_group text
);

create unique index if not exists idx_placements_candidate_active_unique
  on public.placements (candidate_id)
  where deleted_at is null;

-- =========================================================
-- 3. EDUCATION PROGRAMME TABLES
-- =========================================================

create table if not exists public.education_students (
  id text primary key default ('id' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 9)),
  sr_no integer not null,
  center_id text not null references public.centers(id),
  school_no text,
  gr_no text,
  application_date date,
  class_selected text,
  student_name text,
  gender text,
  date_of_birth date,
  birth_certificate_available text,
  place_of_birth text,
  caste_category text,
  religion text,
  religion_other text,
  aadhaar_id_type text,
  aadhaar_number text,
  disability_category text,
  disability_certificate_available text,
  present_address text,
  permanent_address text,
  state text,
  district text,
  pincode text,
  contact_no text,
  alternate_contact_no text,
  mother_name text,
  mother_occupation text,
  mother_occupation_other text,
  father_name text,
  father_occupation text,
  father_occupation_other text,
  number_of_siblings integer,
  siblings_going_to_school text,
  family_monthly_income numeric,
  pre_total_marks numeric,
  pre_obtained_marks numeric,
  pre_reading integer,
  pre_writing integer,
  pre_speaking integer,
  pre_confidence integer,
  pre_understanding integer,
  pre_critical_thinking integer,
  pre_teacher_remarks text,
  post_total_marks numeric,
  post_obtained_marks numeric,
  post_reading integer,
  post_writing integer,
  post_speaking integer,
  post_confidence integer,
  post_understanding integer,
  post_critical_thinking integer,
  post_teacher_remarks text,
  overall_performance_remarks text,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by text
);

create table if not exists public.education_student_photos (
  student_id text primary key references public.education_students(id) on delete cascade,
  image_data text not null,
  updated_at timestamptz not null default now()
);

-- =========================================================
-- 4. ACTIVITY LOGS
-- =========================================================

create table if not exists public.activity_logs (
  id text primary key default ('id' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 9)),
  timestamp timestamptz not null default now(),
  user_id text,
  user_name text,
  user_role text,
  module text,
  action text not null,
  record_type text not null,
  record_id text,
  record_name text,
  details text
);

-- Helpful indexes
create index if not exists idx_candidates_center_active on public.candidates (center_id) where deleted_at is null;
create index if not exists idx_batches_center_active on public.batches (center_id) where deleted_at is null;
create index if not exists idx_batches_trainer_active on public.batches (trainer_id) where deleted_at is null;
create index if not exists idx_trainings_batch_active on public.trainings (batch_id) where deleted_at is null;
create index if not exists idx_edu_center_active on public.education_students (center_id) where deleted_at is null;
create index if not exists idx_activity_timestamp on public.activity_logs (timestamp desc);

-- =========================================================
-- 5. ROW-LEVEL SECURITY (RLS) HELPER & POLICIES
-- =========================================================

create or replace function public.current_app_user()
returns public.users
language sql
stable
security definer
set search_path = public
as $$
  select u.*
  from public.users u
  where u.deleted_at is null
    and u.status = 'Active'
    and (
      u.auth_user_id = auth.uid()
      or (u.email is not null and lower(u.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
    )
  limit 1;
$$;

create or replace function public.app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.current_app_user();
$$;

create or replace function public.app_center_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select center_id from public.current_app_user();
$$;

create or replace function public.app_user_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select id from public.current_app_user();
$$;

alter table public.centers enable row level security;
alter table public.courses enable row level security;
alter table public.funders enable row level security;
alter table public.users enable row level security;
alter table public.batches enable row level security;
alter table public.candidates enable row level security;
alter table public.enrollments enable row level security;
alter table public.trainings enable row level security;
alter table public.placements enable row level security;
alter table public.education_students enable row level security;
alter table public.education_student_photos enable row level security;
alter table public.activity_logs enable row level security;

-- Masters (centers, courses, funders): authenticated active users can read active records; admin manages all
create policy centers_read on public.centers for select
  using (public.app_role() = 'admin' or (public.app_role() is not null and deleted_at is null));
create policy centers_admin_write on public.centers for all
  using (public.app_role() = 'admin') with check (public.app_role() = 'admin');

create policy courses_read on public.courses for select
  using (public.app_role() = 'admin' or (public.app_role() is not null and deleted_at is null));
create policy courses_admin_write on public.courses for all
  using (public.app_role() = 'admin') with check (public.app_role() = 'admin');

create policy funders_read on public.funders for select
  using (public.app_role() = 'admin' or (public.app_role() is not null and deleted_at is null));
create policy funders_admin_write on public.funders for all
  using (public.app_role() = 'admin') with check (public.app_role() = 'admin');

-- Users: authenticated users can read active users; admin manages all
create policy users_read on public.users for select
  using (public.app_role() = 'admin' or (public.app_role() is not null and deleted_at is null));
create policy users_admin_write on public.users for all
  using (public.app_role() = 'admin') with check (public.app_role() = 'admin');

-- Batches
create policy batches_select on public.batches for select
  using (
    public.app_role() = 'admin'
    or (deleted_at is null and (
      (public.app_role() = 'head' and center_id = public.app_center_id())
      or (public.app_role() = 'trainer' and trainer_id = public.app_user_id())
      or public.app_role() = 'placement'
    ))
  );
create policy batches_write on public.batches for all
  using (
    public.app_role() = 'admin'
    or (public.app_role() = 'head' and center_id = public.app_center_id())
  )
  with check (
    public.app_role() = 'admin'
    or (public.app_role() = 'head' and center_id = public.app_center_id())
  );

-- Candidates
create policy candidates_select on public.candidates for select
  using (
    public.app_role() = 'admin'
    or (deleted_at is null and (
      (public.app_role() = 'head' and center_id = public.app_center_id())
      or (public.app_role() = 'trainer' and exists (
        select 1 from public.trainings t
        join public.batches b on b.id = t.batch_id
        where t.candidate_id = candidates.id and t.deleted_at is null and b.deleted_at is null and b.trainer_id = public.app_user_id()
      ))
      or (public.app_role() = 'placement' and exists (
        select 1 from public.trainings t
        where t.candidate_id = candidates.id and t.deleted_at is null and t.status = 'Completed'
      ))
    ))
  );
create policy candidates_write on public.candidates for all
  using (
    public.app_role() = 'admin'
    or (public.app_role() = 'head' and center_id = public.app_center_id())
  )
  with check (
    public.app_role() = 'admin'
    or (public.app_role() = 'head' and center_id = public.app_center_id())
  );

-- Enrollments (hidden from placement role)
create policy enrollments_select on public.enrollments for select
  using (
    public.app_role() = 'admin'
    or (deleted_at is null and (
      (public.app_role() = 'head' and exists (
        select 1 from public.candidates c where c.id = enrollments.candidate_id and c.deleted_at is null and c.center_id = public.app_center_id()
      ))
      or (public.app_role() = 'trainer' and exists (
        select 1 from public.trainings t
        join public.batches b on b.id = t.batch_id
        where t.candidate_id = enrollments.candidate_id and t.deleted_at is null and b.deleted_at is null and b.trainer_id = public.app_user_id()
      ))
    ))
  );
create policy enrollments_write on public.enrollments for all
  using (
    public.app_role() = 'admin'
    or (public.app_role() = 'head' and exists (
      select 1 from public.candidates c where c.id = enrollments.candidate_id and c.deleted_at is null and c.center_id = public.app_center_id()
    ))
  )
  with check (
    public.app_role() = 'admin'
    or (public.app_role() = 'head' and exists (
      select 1 from public.candidates c where c.id = enrollments.candidate_id and c.deleted_at is null and c.center_id = public.app_center_id()
    ))
  );

-- Trainings
create policy trainings_select on public.trainings for select
  using (
    public.app_role() = 'admin'
    or (deleted_at is null and (
      (public.app_role() = 'head' and exists (
        select 1 from public.candidates c where c.id = trainings.candidate_id and c.deleted_at is null and c.center_id = public.app_center_id()
      ))
      or (public.app_role() = 'trainer' and exists (
        select 1 from public.batches b where b.id = trainings.batch_id and b.deleted_at is null and b.trainer_id = public.app_user_id()
      ))
      or (public.app_role() = 'placement' and status = 'Completed')
    ))
  );
create policy trainings_write on public.trainings for all
  using (
    public.app_role() = 'admin'
    or (public.app_role() = 'head' and exists (
      select 1 from public.candidates c where c.id = trainings.candidate_id and c.deleted_at is null and c.center_id = public.app_center_id()
    ))
    or (public.app_role() = 'trainer' and exists (
      select 1 from public.batches b where b.id = trainings.batch_id and b.deleted_at is null and b.trainer_id = public.app_user_id()
    ))
  )
  with check (
    public.app_role() = 'admin'
    or (public.app_role() = 'head' and exists (
      select 1 from public.candidates c where c.id = trainings.candidate_id and c.deleted_at is null and c.center_id = public.app_center_id()
    ))
    or (public.app_role() = 'trainer' and exists (
      select 1 from public.batches b where b.id = trainings.batch_id and b.deleted_at is null and b.trainer_id = public.app_user_id()
    ))
  );

-- Placements
create policy placements_select on public.placements for select
  using (
    public.app_role() = 'admin'
    or (deleted_at is null and (
      (public.app_role() = 'head' and exists (
        select 1 from public.candidates c where c.id = placements.candidate_id and c.deleted_at is null and c.center_id = public.app_center_id()
      ))
      or (public.app_role() = 'trainer' and exists (
        select 1 from public.trainings t
        join public.batches b on b.id = t.batch_id
        where t.candidate_id = placements.candidate_id and t.deleted_at is null and b.deleted_at is null and b.trainer_id = public.app_user_id()
      ))
      or (public.app_role() = 'placement' and exists (
        select 1 from public.trainings t
        where t.candidate_id = placements.candidate_id and t.deleted_at is null and t.status = 'Completed'
      ))
    ))
  );
create policy placements_write on public.placements for all
  using (
    public.app_role() in ('admin', 'placement')
  )
  with check (
    public.app_role() in ('admin', 'placement')
  );

-- Education Students & Photos
create policy edu_select on public.education_students for select
  using (
    public.app_role() = 'admin'
    or (deleted_at is null and public.app_role() = 'head' and center_id = public.app_center_id())
  );
create policy edu_head_write on public.education_students for all
  using (public.app_role() = 'head' and center_id = public.app_center_id())
  with check (public.app_role() = 'head' and center_id = public.app_center_id());
create policy edu_admin_update on public.education_students for update
  using (public.app_role() = 'admin')
  with check (public.app_role() = 'admin');
create policy edu_admin_delete on public.education_students for delete
  using (public.app_role() = 'admin');

create policy edu_photos_select on public.education_student_photos for select
  using (
    exists (
      select 1 from public.education_students s
      where s.id = education_student_photos.student_id
        and (public.app_role() = 'admin' or (s.deleted_at is null and public.app_role() = 'head' and s.center_id = public.app_center_id()))
    )
  );
create policy edu_photos_write on public.education_student_photos for all
  using (
    public.app_role() = 'admin'
    or (public.app_role() = 'head' and exists (
      select 1 from public.education_students s where s.id = education_student_photos.student_id and s.center_id = public.app_center_id()
    ))
  )
  with check (
    public.app_role() = 'admin'
    or (public.app_role() = 'head' and exists (
      select 1 from public.education_students s where s.id = education_student_photos.student_id and s.center_id = public.app_center_id()
    ))
  );

-- Activity Logs
create policy activity_select on public.activity_logs for select
  using (public.app_role() is not null);
create policy activity_insert on public.activity_logs for insert
  with check (public.app_role() is not null);
