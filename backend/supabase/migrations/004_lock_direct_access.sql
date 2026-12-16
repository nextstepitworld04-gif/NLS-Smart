-- Migration 004: Lock down direct Supabase client (anon / authenticated) database access.
-- All application data access goes exclusively through the Express API (/api/*) using SUPABASE_SERVICE_ROLE_KEY.
-- Safe to run repeatedly (idempotent). Existing migrations (001, 002, 003) remain untouched.

-- 1. Enable RLS on every table in schema public
do $$
declare
  tbl record;
begin
  for tbl in
    select tablename
    from pg_tables
    where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security', tbl.tablename);
  end loop;
end
$$;

-- 2. Drop every policy on schema public granting access to anon, authenticated, or public
-- (With RLS enabled and no policies for anon/authenticated, PostgREST denies all direct table access.)
do $$
declare
  pol record;
begin
  for pol in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and (
        roles && array['anon', 'authenticated', 'public']::name[]
      )
  loop
    execute format('drop policy if exists %I on %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  end loop;
end
$$;

-- 3. Revoke all direct privileges on existing tables, sequences, and functions from anon, authenticated, and public
revoke all on all tables in schema public from anon, authenticated, public;
revoke all on all sequences in schema public from anon, authenticated, public;
revoke all on all functions in schema public from anon, authenticated, public;

-- Ensure future tables, sequences, and functions created in schema public are also locked down
alter default privileges in schema public revoke all on tables from anon, authenticated, public;
alter default privileges in schema public revoke all on sequences from anon, authenticated, public;
alter default privileges in schema public revoke all on functions from anon, authenticated, public;

-- 4. Revoke EXECUTE on every SECURITY DEFINER function in schema public from anon, authenticated, and public
-- (Prevents authenticated users from invoking privileged RPCs directly via PostgREST.)
do $$
declare
  fn record;
begin
  for fn in
    select p.oid, p.proname, pg_get_function_identity_arguments(p.oid) as args
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prosecdef = true
      and p.prokind in ('f', 'p')
  loop
    execute format('revoke execute on function public.%I(%s) from anon, authenticated, public', fn.proname, fn.args);
    execute format('grant execute on function public.%I(%s) to service_role', fn.proname, fn.args);
  end loop;
end
$$;

-- Keep backend service_role access intact
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all functions in schema public to service_role;
