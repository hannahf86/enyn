-- What Supabase gives you that a bare Postgres does not.
--
-- Applied before schema.sql when running against a local database, so the
-- same file that goes to Supabase can be proved here first. It creates the
-- auth schema, a users table, auth.uid() reading the same setting
-- PostgREST sets, and the two roles the grants refer to.
--
-- Nothing here is deployed. Supabase already has all of it.

create extension if not exists pgcrypto;
create schema if not exists auth;

create table if not exists auth.users (
  id         uuid primary key default gen_random_uuid(),
  email      text unique,
  created_at timestamptz not null default now()
);

create or replace function auth.uid() returns uuid
language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
end $$;

-- Supabase hands every new object in `public` to anon and authenticated,
-- and nothing here did, so the "anon can read nothing" check passed
-- locally while failing on the real database: the health view is created
-- after the revoke and was quietly granted straight back.
--
-- A shim that is kinder than production is not a test environment, it is
-- a way of not finding out. So: same default, same chance of failing.
alter default privileges in schema public grant all on tables to anon;
alter default privileges in schema public grant all on tables to authenticated;
