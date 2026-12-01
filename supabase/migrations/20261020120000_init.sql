-- Enyn initial schema
-- Core tables for the Studio workspace: profiles, clients, projects, tasks,
-- invoices, time entries, approvals, and client notes.
--
-- Every row is owned by a studio owner (user_id -> auth.users). Row-level
-- security restricts all access to the owning user. Money is stored in integer
-- pence; time is stored in integer minutes.
--
-- Idempotent where practical so it is safe to re-run during development.

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
create extension if not exists pgcrypto; -- gen_random_uuid()

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type project_phase as enum ('discovery', 'design', 'development', 'testing', 'live');
exception when duplicate_object then null; end $$;

do $$ begin
  create type project_status as enum ('active', 'paused', 'complete');
exception when duplicate_object then null; end $$;

do $$ begin
  create type task_status as enum ('todo', 'in_progress', 'done');
exception when duplicate_object then null; end $$;

do $$ begin
  create type invoice_status as enum ('draft', 'issued', 'due', 'overdue', 'confirm_payment', 'paid');
exception when duplicate_object then null; end $$;

do $$ begin
  create type approval_state as enum ('waiting', 'queued', 'approved');
exception when duplicate_object then null; end $$;

do $$ begin
  create type client_status as enum ('active', 'archived');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- updated_at trigger helper
-- ---------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles (one row per auth user)
-- ---------------------------------------------------------------------------
create table if not exists profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  studio_name  text not null default 'My studio',
  display_name text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- clients
-- ---------------------------------------------------------------------------
create table if not exists clients (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  name         text not null,
  contact_name text,
  email        text,
  status       client_status not null default 'active',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists clients_user_id_idx on clients (user_id);

-- ---------------------------------------------------------------------------
-- projects
-- ---------------------------------------------------------------------------
create table if not exists projects (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  client_id        uuid references clients (id) on delete set null,
  name             text not null,
  kind             text,
  phase            project_phase not null default 'discovery',
  status           project_status not null default 'active',
  progress         int not null default 0 check (progress between 0 and 100),
  is_live          boolean not null default false,
  retainer_minutes int not null default 0 check (retainer_minutes >= 0),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists projects_user_id_idx on projects (user_id);
create index if not exists projects_client_id_idx on projects (client_id);

-- ---------------------------------------------------------------------------
-- tasks
-- ---------------------------------------------------------------------------
create table if not exists tasks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  project_id  uuid references projects (id) on delete cascade,
  client_id   uuid references clients (id) on delete set null,
  title       text not null,
  status      task_status not null default 'todo',
  priority    int not null default 0,
  due_date    date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists tasks_user_id_idx on tasks (user_id);
create index if not exists tasks_project_id_idx on tasks (project_id);
create index if not exists tasks_due_date_idx on tasks (user_id, due_date);

-- ---------------------------------------------------------------------------
-- invoices
-- ---------------------------------------------------------------------------
create table if not exists invoices (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  client_id    uuid references clients (id) on delete set null,
  project_id   uuid references projects (id) on delete set null,
  amount_pence integer not null check (amount_pence >= 0),
  status       invoice_status not null default 'draft',
  issued_at    date,
  due_at       date,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists invoices_user_id_idx on invoices (user_id);
create index if not exists invoices_client_id_idx on invoices (client_id);

-- ---------------------------------------------------------------------------
-- time_entries
-- ---------------------------------------------------------------------------
create table if not exists time_entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  project_id  uuid references projects (id) on delete cascade,
  minutes     integer not null default 0 check (minutes >= 0),
  entry_date  date not null default current_date,
  note        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists time_entries_user_id_idx on time_entries (user_id);
create index if not exists time_entries_project_id_idx on time_entries (project_id);

-- ---------------------------------------------------------------------------
-- approvals
-- ---------------------------------------------------------------------------
create table if not exists approvals (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  project_id  uuid references projects (id) on delete cascade,
  client_id   uuid references clients (id) on delete set null,
  title       text not null,
  state       approval_state not null default 'waiting',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists approvals_user_id_idx on approvals (user_id);

-- ---------------------------------------------------------------------------
-- client_notes (inbound notes / files from clients)
-- ---------------------------------------------------------------------------
create table if not exists client_notes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  client_id   uuid references clients (id) on delete cascade,
  project_id  uuid references projects (id) on delete set null,
  title       text,
  body        text,
  file_url    text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists client_notes_user_id_idx on client_notes (user_id);

-- ---------------------------------------------------------------------------
-- events (calendar entries behind "Make space for good work")
-- ---------------------------------------------------------------------------
create table if not exists events (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  project_id   uuid references projects (id) on delete set null,
  client_id    uuid references clients (id) on delete set null,
  title        text not null,
  starts_at    timestamptz not null,
  duration_min int not null default 30 check (duration_min >= 0),
  confirmed    boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists events_user_id_idx on events (user_id);
create index if not exists events_starts_at_idx on events (user_id, starts_at);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','clients','projects','tasks','invoices','time_entries','approvals','client_notes','events'
  ]
  loop
    execute format('drop trigger if exists set_updated_at on %I', t);
    execute format(
      'create trigger set_updated_at before update on %I
         for each row execute function set_updated_at()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- New-user bootstrap: create a profile row on signup
-- ---------------------------------------------------------------------------
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, split_part(new.email, '@', 1))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table profiles     enable row level security;
alter table clients      enable row level security;
alter table projects     enable row level security;
alter table tasks        enable row level security;
alter table invoices     enable row level security;
alter table time_entries enable row level security;
alter table approvals    enable row level security;
alter table client_notes enable row level security;
alter table events       enable row level security;

-- profiles: keyed by id (= auth.uid())
drop policy if exists "profiles_select_own" on profiles;
create policy "profiles_select_own" on profiles for select using (auth.uid() = id);
drop policy if exists "profiles_update_own" on profiles;
create policy "profiles_update_own" on profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- Owner-scoped tables: full CRUD where user_id = auth.uid().
do $$
declare t text;
begin
  foreach t in array array[
    'clients','projects','tasks','invoices','time_entries','approvals','client_notes','events'
  ]
  loop
    execute format('drop policy if exists "%1$s_select_own" on %1$s', t);
    execute format('create policy "%1$s_select_own" on %1$s for select using (auth.uid() = user_id)', t);

    execute format('drop policy if exists "%1$s_insert_own" on %1$s', t);
    execute format('create policy "%1$s_insert_own" on %1$s for insert with check (auth.uid() = user_id)', t);

    execute format('drop policy if exists "%1$s_update_own" on %1$s', t);
    execute format('create policy "%1$s_update_own" on %1$s for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);

    execute format('drop policy if exists "%1$s_delete_own" on %1$s', t);
    execute format('create policy "%1$s_delete_own" on %1$s for delete using (auth.uid() = user_id)', t);
  end loop;
end $$;
