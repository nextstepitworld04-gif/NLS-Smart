-- Migration 005: Private Storage bucket for student photos & AES-256-GCM encrypted Aadhaar/PAN columns.
-- Additive changes only. Existing migrations (001-004) remain untouched. Safe to run repeatedly.

-- =========================================================
-- 1. PRIVATE SUPABASE STORAGE BUCKET ("student-photos")
-- =========================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('student-photos', 'student-photos', false, 2097152, array['image/jpeg'])
on conflict (id) do update
  set public = false,
      file_size_limit = 2097152,
      allowed_mime_types = array['image/jpeg'];

-- Drop any permissive client policies targeting student-photos in storage.objects (Express uses service_role)
do $$
declare
  pol record;
begin
  for pol in
    select policyname
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and roles && array['anon', 'authenticated', 'public']::name[]
      and (qual ilike '%student-photos%' or with_check ilike '%student-photos%')
  loop
    execute format('drop policy if exists %I on storage.objects', pol.policyname);
  end loop;
end
$$;

-- Store storage object path on education_student_photos; allow image_data to be NULL for new/migrated records
alter table public.education_student_photos
  add column if not exists storage_path text;

alter table public.education_student_photos
  alter column image_data drop not null;

-- =========================================================
-- 2. ENCRYPTED COLUMNS & HMAC HASHES (AADHAAR / PAN)
-- =========================================================

alter table public.enrollments
  add column if not exists aadhaar_enc text,
  add column if not exists aadhaar_hash text,
  add column if not exists pan_enc text,
  add column if not exists pan_hash text,
  add column if not exists id_key_version integer not null default 1;

alter table public.enrollments
  alter column aadhar drop not null;

create index if not exists idx_enrollments_aadhaar_hash
  on public.enrollments (aadhaar_hash)
  where aadhaar_hash is not null and deleted_at is null;

alter table public.education_students
  add column if not exists aadhaar_enc text,
  add column if not exists aadhaar_hash text,
  add column if not exists id_key_version integer not null default 1;

create index if not exists idx_education_aadhaar_hash
  on public.education_students (aadhaar_hash)
  where aadhaar_hash is not null and deleted_at is null;

-- =========================================================
-- 3. UPDATE ATOMIC IMPORT CHUNK HELPER FOR ENCRYPTED COLUMNS
-- =========================================================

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
          aadhar = case when v_patch ? 'aadhar' then v_patch ->> 'aadhar' else aadhar end,
          aadhaar_enc = case when v_patch ? 'aadhaar_enc' then v_patch ->> 'aadhaar_enc' else aadhaar_enc end,
          aadhaar_hash = case when v_patch ? 'aadhaar_hash' then v_patch ->> 'aadhaar_hash' else aadhaar_hash end,
          pan = case when v_patch ? 'pan' then v_patch ->> 'pan' else pan end,
          pan_enc = case when v_patch ? 'pan_enc' then v_patch ->> 'pan_enc' else pan_enc end,
          pan_hash = case when v_patch ? 'pan_hash' then v_patch ->> 'pan_hash' else pan_hash end,
          id_key_version = case when v_patch ? 'id_key_version' then coalesce(nullif(v_patch ->> 'id_key_version', '')::integer, id_key_version) else id_key_version end,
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
