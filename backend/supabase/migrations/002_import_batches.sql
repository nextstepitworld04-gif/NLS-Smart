-- Migration 002: Bulk import batches tracking, RLS policies, import_batch_id columns, and atomic chunk commit RPC.

create table if not exists public.import_batches (
  id text primary key default ('imp' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 9)),
  module text not null,
  created_by text not null,
  center_id text references public.centers(id) on delete set null,
  file_name text,
  total_rows integer not null default 0,
  imported integer not null default 0,
  updated integer not null default 0,
  skipped integer not null default 0,
  failed integer not null default 0,
  created_at timestamptz not null default now(),
  undone_at timestamptz
);

create index if not exists idx_import_batches_creator_time
  on public.import_batches (created_by, created_at desc);

alter table public.import_batches enable row level security;

create policy import_batches_select on public.import_batches for select
  using (
    public.app_role() = 'admin'
    or created_by = public.app_user_id()
    or (public.app_role() = 'head' and center_id = public.app_center_id())
  );

create policy import_batches_insert on public.import_batches for insert
  with check (
    public.app_role() is not null
    and created_by = public.app_user_id()
    and (
      public.app_role() <> 'head'
      or center_id = public.app_center_id()
    )
  );

create policy import_batches_update on public.import_batches for update
  using (
    public.app_role() = 'admin'
    or created_by = public.app_user_id()
  )
  with check (
    public.app_role() = 'admin'
    or created_by = public.app_user_id()
  );

-- Add nullable import_batch_id to all target tables without modifying existing columns
alter table public.centers add column if not exists import_batch_id text references public.import_batches(id) on delete set null;
alter table public.courses add column if not exists import_batch_id text references public.import_batches(id) on delete set null;
alter table public.funders add column if not exists import_batch_id text references public.import_batches(id) on delete set null;
alter table public.users add column if not exists import_batch_id text references public.import_batches(id) on delete set null;
alter table public.candidates add column if not exists import_batch_id text references public.import_batches(id) on delete set null;
alter table public.enrollments add column if not exists import_batch_id text references public.import_batches(id) on delete set null;
alter table public.trainings add column if not exists import_batch_id text references public.import_batches(id) on delete set null;
alter table public.placements add column if not exists import_batch_id text references public.import_batches(id) on delete set null;
alter table public.education_students add column if not exists import_batch_id text references public.import_batches(id) on delete set null;

create index if not exists idx_centers_import_batch on public.centers (import_batch_id) where import_batch_id is not null;
create index if not exists idx_courses_import_batch on public.courses (import_batch_id) where import_batch_id is not null;
create index if not exists idx_funders_import_batch on public.funders (import_batch_id) where import_batch_id is not null;
create index if not exists idx_users_import_batch on public.users (import_batch_id) where import_batch_id is not null;
create index if not exists idx_candidates_import_batch on public.candidates (import_batch_id) where import_batch_id is not null;
create index if not exists idx_enrollments_import_batch on public.enrollments (import_batch_id) where import_batch_id is not null;
create index if not exists idx_trainings_import_batch on public.trainings (import_batch_id) where import_batch_id is not null;
create index if not exists idx_placements_import_batch on public.placements (import_batch_id) where import_batch_id is not null;
create index if not exists idx_edu_import_batch on public.education_students (import_batch_id) where import_batch_id is not null;

-- Atomic chunk commit helper: inserts and updates an entire chunk inside one transaction.
create or replace function public.exec_import_chunk(
  p_table text,
  p_inserts jsonb default '[]'::jsonb,
  p_updates jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_upd jsonb;
  v_id text;
  v_patch jsonb;
  v_inserted_count integer := 0;
  v_updated_count integer := 0;
begin
  if p_table not in (
    'centers', 'courses', 'funders', 'users',
    'candidates', 'enrollments', 'trainings', 'placements', 'education_students'
  ) then
    raise exception 'Unsupported import target table';
  end if;

  if p_inserts is not null and jsonb_array_length(p_inserts) > 0 then
    if p_table = 'centers' then
      insert into public.centers select * from jsonb_populate_recordset(null::public.centers, p_inserts);
    elsif p_table = 'courses' then
      insert into public.courses select * from jsonb_populate_recordset(null::public.courses, p_inserts);
    elsif p_table = 'funders' then
      insert into public.funders select * from jsonb_populate_recordset(null::public.funders, p_inserts);
    elsif p_table = 'users' then
      insert into public.users select * from jsonb_populate_recordset(null::public.users, p_inserts);
    elsif p_table = 'candidates' then
      insert into public.candidates select * from jsonb_populate_recordset(null::public.candidates, p_inserts);
    elsif p_table = 'enrollments' then
      insert into public.enrollments select * from jsonb_populate_recordset(null::public.enrollments, p_inserts);
    elsif p_table = 'trainings' then
      insert into public.trainings select * from jsonb_populate_recordset(null::public.trainings, p_inserts);
    elsif p_table = 'placements' then
      insert into public.placements select * from jsonb_populate_recordset(null::public.placements, p_inserts);
    elsif p_table = 'education_students' then
      insert into public.education_students select * from jsonb_populate_recordset(null::public.education_students, p_inserts);
    end if;
    get diagnostics v_inserted_count = row_count;
  end if;

  if p_updates is not null and jsonb_array_length(p_updates) > 0 then
    for v_upd in select * from jsonb_array_elements(p_updates)
    loop
      v_id := v_upd ->> 'id';
      v_patch := v_upd -> 'patch';
      if v_id is null or v_patch is null then
        raise exception 'Invalid update entry in import chunk';
      end if;

      if p_table = 'centers' then
        update public.centers set
          name = coalesce(v_patch ->> 'name', name),
          code = coalesce(v_patch ->> 'code', code),
          address = coalesce(v_patch ->> 'address', address),
          city = case when v_patch ? 'city' then v_patch ->> 'city' else city end,
          district = case when v_patch ? 'district' then v_patch ->> 'district' else district end,
          state = case when v_patch ? 'state' then v_patch ->> 'state' else state end,
          pincode = case when v_patch ? 'pincode' then v_patch ->> 'pincode' else pincode end,
          phone = case when v_patch ? 'phone' then v_patch ->> 'phone' else phone end,
          email = case when v_patch ? 'email' then v_patch ->> 'email' else email end,
          status = coalesce(v_patch ->> 'status', status)
        where id = v_id and deleted_at is null;
      elsif p_table = 'courses' then
        update public.courses set
          name = coalesce(v_patch ->> 'name', name),
          code = case when v_patch ? 'code' then v_patch ->> 'code' else code end,
          duration = case when v_patch ? 'duration' then nullif(v_patch ->> 'duration', '')::integer else duration end,
          description = case when v_patch ? 'description' then v_patch ->> 'description' else description end,
          status = coalesce(v_patch ->> 'status', status)
        where id = v_id and deleted_at is null;
      elsif p_table = 'funders' then
        update public.funders set
          name = coalesce(v_patch ->> 'name', name),
          contact_person = case when v_patch ? 'contact_person' then v_patch ->> 'contact_person' else contact_person end,
          phone = case when v_patch ? 'phone' then v_patch ->> 'phone' else phone end,
          email = case when v_patch ? 'email' then v_patch ->> 'email' else email end,
          status = coalesce(v_patch ->> 'status', status)
        where id = v_id and deleted_at is null;
      elsif p_table = 'users' then
        update public.users set
          full_name = coalesce(v_patch ->> 'full_name', full_name),
          email = case when v_patch ? 'email' then v_patch ->> 'email' else email end,
          phone = case when v_patch ? 'phone' then v_patch ->> 'phone' else phone end,
          role = coalesce(v_patch ->> 'role', role),
          center_id = case when v_patch ? 'center_id' then v_patch ->> 'center_id' else center_id end,
          status = coalesce(v_patch ->> 'status', status)
        where id = v_id and deleted_at is null;
      elsif p_table = 'enrollments' then
        update public.enrollments set
          funder_id = case when v_patch ? 'funder_id' then v_patch ->> 'funder_id' else funder_id end,
          gender = case when v_patch ? 'gender' then v_patch ->> 'gender' else gender end,
          address = coalesce(v_patch ->> 'address', address),
          location = case when v_patch ? 'location' then v_patch ->> 'location' else location end,
          phone = case when v_patch ? 'phone' then v_patch ->> 'phone' else phone end,
          whatsapp = case when v_patch ? 'whatsapp' then v_patch ->> 'whatsapp' else whatsapp end,
          email = case when v_patch ? 'email' then v_patch ->> 'email' else email end,
          aadhar = coalesce(v_patch ->> 'aadhar', aadhar),
          pan = case when v_patch ? 'pan' then v_patch ->> 'pan' else pan end,
          qualification = case when v_patch ? 'qualification' then v_patch ->> 'qualification' else qualification end,
          specialization = case when v_patch ? 'specialization' then v_patch ->> 'specialization' else specialization end,
          dob = coalesce(nullif(v_patch ->> 'dob', '')::date, dob),
          age = case when v_patch ? 'age' then nullif(v_patch ->> 'age', '')::integer else age end,
          age_category = case when v_patch ? 'age_category' then v_patch ->> 'age_category' else age_category end,
          annual_income = case when v_patch ? 'annual_income' then nullif(v_patch ->> 'annual_income', '')::numeric else annual_income end,
          guardian_occupation = case when v_patch ? 'guardian_occupation' then v_patch ->> 'guardian_occupation' else guardian_occupation end
        where id = v_id and deleted_at is null;
      elsif p_table = 'trainings' then
        update public.trainings set
          batch_id = case when v_patch ? 'batch_id' then v_patch ->> 'batch_id' else batch_id end,
          status = coalesce(v_patch ->> 'status', status),
          drop_reason = case when v_patch ? 'drop_reason' then v_patch ->> 'drop_reason' else drop_reason end,
          pre_marks = case when v_patch ? 'pre_marks' then nullif(v_patch ->> 'pre_marks', '')::numeric else pre_marks end,
          mid_marks = case when v_patch ? 'mid_marks' then nullif(v_patch ->> 'mid_marks', '')::numeric else mid_marks end,
          post_marks = case when v_patch ? 'post_marks' then nullif(v_patch ->> 'post_marks', '')::numeric else post_marks end,
          total_marks = case when v_patch ? 'total_marks' then nullif(v_patch ->> 'total_marks', '')::numeric else total_marks end,
          percentage = case when v_patch ? 'percentage' then nullif(v_patch ->> 'percentage', '')::numeric else percentage end,
          grade = case when v_patch ? 'grade' then v_patch ->> 'grade' else grade end,
          certificate = case when v_patch ? 'certificate' then v_patch ->> 'certificate' else certificate end
        where id = v_id and deleted_at is null;
      elsif p_table = 'placements' then
        update public.placements set
          status = coalesce(v_patch ->> 'status', status),
          company = case when v_patch ? 'company' then v_patch ->> 'company' else company end,
          designation = case when v_patch ? 'designation' then v_patch ->> 'designation' else designation end,
          joining_date = case when v_patch ? 'joining_date' then nullif(v_patch ->> 'joining_date', '')::date else joining_date end,
          joining_month = case when v_patch ? 'joining_month' then v_patch ->> 'joining_month' else joining_month end,
          salary = case when v_patch ? 'salary' then nullif(v_patch ->> 'salary', '')::numeric else salary end,
          fu1_date = case when v_patch ? 'fu1_date' then nullif(v_patch ->> 'fu1_date', '')::date else fu1_date end,
          fu1_remarks = case when v_patch ? 'fu1_remarks' then v_patch ->> 'fu1_remarks' else fu1_remarks end,
          fu2_date = case when v_patch ? 'fu2_date' then nullif(v_patch ->> 'fu2_date', '')::date else fu2_date end,
          fu2_remarks = case when v_patch ? 'fu2_remarks' then v_patch ->> 'fu2_remarks' else fu2_remarks end,
          fu3_date = case when v_patch ? 'fu3_date' then nullif(v_patch ->> 'fu3_date', '')::date else fu3_date end,
          fu3_remarks = case when v_patch ? 'fu3_remarks' then v_patch ->> 'fu3_remarks' else fu3_remarks end,
          evidence_proof = case when v_patch ? 'evidence_proof' then v_patch ->> 'evidence_proof' else evidence_proof end,
          evidence_link = case when v_patch ? 'evidence_link' then v_patch ->> 'evidence_link' else evidence_link end
        where id = v_id and deleted_at is null;
      end if;

      v_updated_count := v_updated_count + 1;
    end loop;
  end if;

  return jsonb_build_object('inserted', v_inserted_count, 'updated', v_updated_count);
end;
$$;

revoke all on function public.exec_import_chunk(text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.exec_import_chunk(text, jsonb, jsonb) to service_role;
