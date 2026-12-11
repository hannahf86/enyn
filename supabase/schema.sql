-- ============================================================
-- ENYN — THE SCHEMA
-- ============================================================
-- One file. Apply it to an empty Supabase project and you have the whole
-- database: tables, tenancy, policies, a seed function and a health check
-- that tells you whether it worked. Safe to run twice.
--
-- Two decisions are load-bearing and everything else follows from them.
--
-- 1. THE BOUNDARY IS THE DATABASE. Every row carries a workspace_id, and
--    row-level security decides what comes back. A route that forgets to
--    filter cannot leak another workspace's rows, because Postgres will not
--    send them. This is the one thing carried over from the portal Enyn
--    replaces, where the boundary lived in application code behind a
--    service-role key and a single missing filter was a leak with nothing
--    underneath it.
--
-- 2. THAT REQUIRES SUPABASE AUTH, not NextAuth. Policies need auth.uid() to
--    be a real value inside Postgres, which means the session has to be a
--    Supabase session. Lindon uses NextAuth with a JWT, which is why its
--    tenancy is enforced in code instead. We are deliberately diverging.
--
-- Login comes last, but identity does not: locally the app signs in once as
-- a seeded user, so auth.uid() is populated and the policies below are live
-- the whole way through development.

create extension if not exists pgcrypto;

-- ============================================================
-- 0. BRINGING AN OLDER DATABASE FORWARD
-- ============================================================
-- This file was edited in place while no database existed. One does
-- now, so from here it also has to be able to upgrade itself: a
-- `create table if not exists` does nothing to a table that is already
-- there, and a column added above would never appear.
--
-- Renames go first, before the creates below would make an empty table
-- alongside the one with the rows in it. Column additions go at the
-- end, once every table exists either way.
--
-- When the first real client data lands, this stops being enough and
-- numbered migrations start. Until then, one file that can be run
-- against anything.

alter table if exists project_files rename to files;

-- Every column added to this file since a database was last built from
-- it. Each one is also declared inline on its table below, so a new
-- database reaches this block with nothing to do: `alter table if
-- exists` on a table that does not exist yet is a no-op.
--
-- They have to be HERE rather than at the end, because an index or a
-- constraint further down can name a column added here, and that index
-- is built long before the end of the file. Adding `expires_on` after
-- `files_expiring_idx` tries to use it is a failure on a real database
-- and silence on a new one — which is exactly how it got shipped.
alter table if exists clients       add column if not exists logo_url text;
alter table if exists memberships   add column if not exists display_name text;
alter table if exists tasks         add column if not exists estimate_mins int;
alter table if exists tasks         add column if not exists area_id uuid;
alter table if exists projects      add column if not exists area_id uuid;
alter table if exists goals         add column if not exists area_id uuid;
alter table if exists working_days  add column if not exists area_id uuid;
alter table if exists files         add column if not exists expires_on date;
alter table if exists files         add column if not exists updated_at timestamptz not null default now();

-- A file no longer has to belong to a project: null means it is the
-- studio's own. On a database created before that was true the column
-- is still NOT NULL.
alter table if exists files alter column project_id drop not null;

-- A project no longer has to belong to a client either; see the table.
alter table if exists projects alter column client_id drop not null;

-- tasks.kind is superseded by area_id and left alone deliberately: it
-- is NOT NULL with a default on older databases, so inserts that
-- ignore it still work, and dropping a column from a block that runs
-- on every re-run is a way to lose something you meant to keep.

-- ============================================================
-- 1. WHO
-- ============================================================

create table if not exists workspaces (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  -- Which theme the workspace opens in. A default, not a rule: whoever is
  -- looking can switch, and their choice wins.
  theme       text not null default 'dark' check (theme in ('light', 'dark')),
  created_at  timestamptz not null default now()
);

-- Unlimited, and archived rather than deleted: "what did I do for them in
-- June" has to stay answerable after they stop being a client.
create table if not exists clients (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces (id) on delete cascade,
  -- Who you invoice: "Forma". Distinct from the person you actually
  -- talk to, who changes jobs while the client stays the client.
  name          text not null,
  company       text,
  contact_name  text,
  -- Shown beside their messages and on their portal later. Null is
  -- normal and renders as initials; most clients never send you one.
  logo_url      text,
  email         text,
  phone         text,
  website       text,
  -- The design shows "London · GMT · 09:00–17:00" on the client card. Their
  -- zone, not yours: the point of showing it is that they are not in yours.
  time_zone     text,
  hours_from    time,
  hours_to      time,
  notes         text,
  archived      boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  unique (workspace_id, id)
);

-- Scoped, not global. Two freelancers may work for the same company, and a
-- global unique on email would mean whoever got there first owns that
-- address for everybody.
create unique index if not exists clients_email_key
  on clients (workspace_id, lower(email)) where email is not null;

-- One row per person per workspace. Solo today — the owner, and nobody
-- else — but the client portal will add rows with role 'client', so the
-- table exists now rather than being retrofitted around live data later.
-- There is no 'member' role: seats were cut deliberately.
create table if not exists memberships (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  workspace_id uuid not null references workspaces (id) on delete cascade,
  role         text not null check (role in ('owner', 'client')),
  -- Required for a client, always null for an owner. A client row with no
  -- client sees nothing; an owner row with one implies a scoping that is
  -- never applied. Both are bugs, so the database refuses them.
  client_id    uuid,
  -- What to call you. "Hello Hannah", not "Hello hannah@jorvikweb.dev".
  -- Here rather than on the workspace because the greeting is to a
  -- person and a workspace will eventually have two of them.
  display_name text,
  -- Where the draggable cards ended up. Per person, not per workspace: it
  -- is a preference, and the portal's client members will want their own.
  card_layout  jsonb not null default '[]'::jsonb,
  invited_at   timestamptz,
  created_at   timestamptz not null default now(),

  unique (user_id, workspace_id),
  constraint membership_client_shape check (
    (role = 'client' and client_id is not null) or
    (role = 'owner'  and client_id is null)
  ),
  constraint memberships_client_fk
    foreign key (workspace_id, client_id) references clients (workspace_id, id) on delete cascade
);

create index if not exists memberships_user_idx on memberships (user_id);

-- ============================================================
-- 2. WHO IS ASKING
-- ============================================================
-- Security definer, every one of them, and that is not an optimisation.
--
-- A policy that reads the table it protects recurses: Postgres raises
-- "infinite recursion detected in policy for relation memberships", the
-- select returns an error rather than rows, and the application reads that
-- as "no membership" and signs nobody in. That has happened, to everybody,
-- for weeks. Putting the lookup behind a definer function breaks the loop.
--
-- The rule for anything added later: never reference a table from its own
-- policy. Put the lookup here.

create or replace function public.auth_workspace_ids()
returns setof uuid language sql stable security definer
set search_path = public
as $$
  select workspace_id from memberships
  where user_id = auth.uid() and role = 'owner'
$$;

create or replace function public.auth_client_ids()
returns setof uuid language sql stable security definer
set search_path = public
as $$
  select client_id from memberships
  where user_id = auth.uid() and role = 'client' and client_id is not null
$$;

-- The workspace a row you create belongs to.
--
-- Asks "which workspace do you own", not "which are you in": being somebody
-- else's client says nothing about where work you create should live.
-- Returns null when that has no answer — nobody, or more than one — and
-- combined with NOT NULL on every workspace_id, an ambiguous caller gets an
-- error at the moment they write rather than a row filed under a coin toss.
create or replace function public.auth_workspace_id()
returns uuid language sql stable security definer
set search_path = public
as $$
  select m.workspace_id from memberships m
  where m.user_id = auth.uid() and m.role = 'owner'
    and (select count(*) from memberships m2
         where m2.user_id = auth.uid() and m2.role = 'owner') = 1
$$;

revoke all on function public.auth_workspace_ids() from public, anon;
revoke all on function public.auth_client_ids()    from public, anon;
revoke all on function public.auth_workspace_id()  from public, anon;
grant execute on function public.auth_workspace_ids() to authenticated;
grant execute on function public.auth_client_ids()    to authenticated;
grant execute on function public.auth_workspace_id()  to authenticated;

-- clients is declared in section 1, before this function exists, so its
-- default is set here instead of inline. It gets the same floor as every
-- other table: a route that forgets to pass workspace_id still writes a
-- correctly owned row, rather than one the policy then refuses.
--
-- memberships deliberately does NOT get one. Adding somebody to a
-- workspace is never incidental, and a default would make the one write
-- that grants access the one write nobody has to think about.
alter table clients alter column workspace_id set default public.auth_workspace_id();

-- ============================================================
-- 3. THE WORK
-- ============================================================
-- Every table from here follows the same three rules, and they are the
-- whole tenancy model:
--
--   workspace_id uuid not null default public.auth_workspace_id()
--       NOT NULL so a row can never belong to nobody — invisible to
--       everyone, deleted by nothing, data loss that looks like a UI bug.
--       Defaulted so a route that forgets is not the difference between
--       working and broken.
--
--   unique (workspace_id, id)
--       Not redundant: it is the target a child's composite key points at.
--
--   foreign key (workspace_id, parent_id) references parent (workspace_id, id)
--       Rather than (parent_id) alone. Foreign keys are checked by the
--       system rather than under row-level security, so a single-column key
--       lets a row carry your workspace id and somebody else's parent — a
--       row belonging to two tenants at once. The composite key makes that
--       unwritable by anyone, service role included.
--
--       Where such a key is ON DELETE SET NULL it must name the column to
--       null — "set null (project_id)". Without the list Postgres nulls
--       every column in the key, workspace_id included, and that column is
--       NOT NULL, so deleting a project that has an invoice on it fails
--       with a constraint error naming the wrong problem. Found by
--       deleting a seeded project; test/tenancy.sql covers it now.

-- The kind of work a thing is, above projects and goals both.
--
-- Design, Development, Admin. Rows rather than an enum because they
-- are yours to rename, and because a working day points at one: a
-- Monday that is a design day is a row referencing a row, not a string
-- matched against a string.
create table if not exists areas (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  key          text not null,
  name         text not null,
  order_index  int not null default 0,
  created_at   timestamptz not null default now(),

  unique (workspace_id, id),
  unique (workspace_id, key)
);

-- The four stages across the top of a project. Fixed in the UI, rows here,
-- so renaming "build" to "development" is an edit rather than a migration.
-- `key` is what code matches on; `name` is what the screen shows, and only
-- the name is safe to change.
create table if not exists stages (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  key          text not null check (key in ('discovery', 'design', 'build', 'handover')),
  name         text not null,
  order_index  int not null,
  created_at   timestamptz not null default now(),

  unique (workspace_id, id),
  unique (workspace_id, key)
);

create table if not exists projects (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  -- Null means it is your own: professional development, the studio
  -- site, a tool you are building for yourself. That work is a project
  -- in every way that matters — it has milestones, tasks, hours and a
  -- place in the week — and the only honest alternatives were to invent
  -- a fake client for it or to keep it somewhere else entirely, where
  -- the planner could not see it.
  client_id    uuid,
  -- Which kind of work this is. Tasks inherit it unless they say
  -- otherwise, because a task on a website build is design work
  -- without anybody having to tell it so.
  area_id      uuid,
  name         text not null,
  summary      text,
  -- A fixed-scope build ends; a retainer does not, and bills monthly for an
  -- allowance of hours instead. Two shapes, one table, because everything
  -- else about them — files, tasks, calls, invoices — is identical.
  kind         text not null default 'project' check (kind in ('project', 'retainer')),
  status       text not null default 'active'
                 check (status in ('active', 'paused', 'complete')),
  -- Which of the four it is in now. Nullable because a project can be
  -- booked before it has started.
  stage_id     uuid,
  start_date   date,
  due_date     date,
  fee          numeric(10, 2),
  retainer_hours numeric(6, 2),
  archived     boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  unique (workspace_id, id),
  constraint projects_client_fk
    foreign key (workspace_id, client_id) references clients (workspace_id, id) on delete cascade,
  constraint projects_stage_fk
    foreign key (workspace_id, stage_id) references stages (workspace_id, id) on delete set null (stage_id),
  constraint projects_area_fk
    foreign key (workspace_id, area_id) references areas (workspace_id, id) on delete set null (area_id)
);

create index if not exists projects_client_idx on projects (client_id);
create index if not exists projects_live_idx   on projects (workspace_id, status) where archived = false;

-- A milestone belongs to a project and sits inside one of the four stages.
create table if not exists milestones (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  project_id   uuid not null,
  stage_id     uuid not null,
  name         text not null,
  description  text,
  due_date     date,
  status       text not null default 'not_started'
                 check (status in ('not_started', 'in_progress', 'complete')),
  order_index  int not null default 0,
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  unique (workspace_id, id),
  constraint milestones_project_fk
    foreign key (workspace_id, project_id) references projects (workspace_id, id) on delete cascade,
  constraint milestones_stage_fk
    foreign key (workspace_id, stage_id) references stages (workspace_id, id) on delete restrict
);

create index if not exists milestones_project_idx on milestones (project_id, order_index);

-- The work itself. Usually inside a milestone, but not always: "chase the
-- Companies House filing" is a real task with no project, and forcing it to
-- invent one is how a to-do list stops being used.
create table if not exists tasks (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  project_id   uuid,
  milestone_id uuid,
  title        text not null,
  detail       text,
  -- Five states. 'scheduled' earns its place because work you have found
  -- time for is in a different state from work that is merely next, and
  -- 'blocked' earns its place because waiting on a client is the most
  -- common state in freelance work and the one nothing else shows you.
  status       text not null default 'not_started'
                 check (status in ('not_started', 'scheduled', 'in_progress', 'blocked', 'complete')),
  -- Which kind of work, and so which days it can be done on. Null
  -- means "take it from the project"; a task with neither can be done
  -- on any working day.
  area_id      uuid,
  -- How long you think it will take. Null means you have not said,
  -- which the planner shows rather than guesses at: a day that looks
  -- half empty because three tasks have no estimate is worse than a
  -- day that admits it does not know.
  estimate_mins int check (estimate_mins is null or estimate_mins > 0),
  -- When it became blocked, so the dashboard can say "waiting 9 days"
  -- rather than just "waiting". A date is the whole value of the card.
  blocked_at   timestamptz,
  blocked_on   text check (blocked_on in ('client', 'someone_else')),
  due_date     date,
  order_index  int not null default 0,
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  unique (workspace_id, id),
  -- A blocked task has to say when it became blocked, or the card lies.
  constraint task_blocked_shape check (
    (status = 'blocked' and blocked_at is not null) or
    (status <> 'blocked')
  ),
  constraint tasks_project_fk
    foreign key (workspace_id, project_id) references projects (workspace_id, id) on delete cascade,
  constraint tasks_milestone_fk
    foreign key (workspace_id, milestone_id) references milestones (workspace_id, id) on delete set null (milestone_id),
  constraint tasks_area_fk
    foreign key (workspace_id, area_id) references areas (workspace_id, id) on delete set null (area_id)
);

create index if not exists tasks_due_idx     on tasks (workspace_id, due_date) where completed_at is null;
create index if not exists tasks_blocked_idx on tasks (workspace_id, blocked_at) where status = 'blocked';
create index if not exists tasks_project_idx on tasks (project_id, order_index);

-- Files, both directions, with a note saying what the thing is. The note is
-- the difference between a file you can use and a file you have to ask
-- about, and it is editable after the fact — the portal this replaces
-- shipped it read-only and that was wrong.
-- Files, both kinds, in one table.
--
-- A wireframe PDF attached to a project and a signed contract that
-- belongs to the studio are the same object: a name, a note, and
-- somewhere it lives. Two tables would mean two upload paths, two sets
-- of policies and a union query the first time anybody asks for
-- everything belonging to one client.
--
-- A null project_id means it is the studio's own — a contract, an
-- insurance certificate, your terms. That also makes it private by
-- construction rather than by remembering: the client read policy
-- matches on "project_id is one of yours", and null is never one of
-- yours.
create table if not exists files (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  project_id   uuid,
  milestone_id uuid,
  name         text not null,
  description  text,
  -- {workspaceId}/{projectId}/{file}, or {workspaceId}/studio/{file}
  -- for the studio's own. The bucket policies match on the first
  -- segment, so the path carries the tenancy — never build one by
  -- hand, use storagePath() in lib/storage.ts.
  storage_path text,
  -- Or it is not a file at all: a Figma workspace sits in the same
  -- list as a PDF, which is right, because to the person reading it
  -- they are both "the thing we are working from".
  link_url     text,
  file_type    text,
  file_size    bigint,
  -- When it stops being true. An insurance certificate, a domain, a
  -- DBS check. The one thing a filing cabinet should do for you is
  -- tell you before something lapses.
  expires_on   date,
  uploaded_by  text not null default 'owner' check (uploaded_by in ('owner', 'client')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  unique (workspace_id, id),
  constraint file_has_a_body check (storage_path is not null or link_url is not null),
  -- A milestone implies a project. A file filed under a milestone of
  -- a project it does not belong to is not a thing.
  constraint milestone_implies_project check (milestone_id is null or project_id is not null),
  constraint files_project_fk
    foreign key (workspace_id, project_id) references projects (workspace_id, id) on delete cascade,
  constraint files_milestone_fk
    foreign key (workspace_id, milestone_id) references milestones (workspace_id, id) on delete set null (milestone_id)
);

create index if not exists files_project_idx on files (project_id, created_at desc);
-- The studio's own shelf, which is the one with no project on it.
create index if not exists files_studio_idx
  on files (workspace_id, created_at desc) where project_id is null;
create index if not exists files_expiring_idx
  on files (workspace_id, expires_on) where expires_on is not null;

-- ============================================================
-- 4. TIME
-- ============================================================
-- Two different facts, two tables. "12 of 18 hours" only means anything if
-- both exist: 18 is what you set aside, 12 is what you actually did. One
-- table holding both would have to guess which question it was answering,
-- and billing by time later needs the second one to be real.

-- Planned. Time set aside, which is what the calendar draws.
create table if not exists time_blocks (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  project_id   uuid,
  task_id      uuid,
  goal_id      uuid,
  title        text not null,
  -- Colour follows kind, and every block is labelled with its kind too, so
  -- colour is never the only thing carrying the meaning.
  kind         text not null default 'client'
                 check (kind in ('client', 'development', 'call', 'admin')),
  -- A moment, not a wall-clock string. Times are London, named explicitly
  -- in the application, never the machine's zone: Vercel runs in UTC and
  -- the browser does not, so an unnamed zone renders the same block an
  -- hour apart either side of a hydration.
  starts_at    timestamptz not null,
  ends_at      timestamptz not null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  unique (workspace_id, id),
  constraint block_ends_after_start check (ends_at > starts_at),
  -- A day is not a block. Anything longer is a typo in a form, and it
  -- would paint over a whole week of the calendar.
  constraint block_not_absurd check (ends_at - starts_at <= interval '12 hours'),
  constraint blocks_project_fk
    foreign key (workspace_id, project_id) references projects (workspace_id, id) on delete cascade,
  constraint blocks_task_fk
    foreign key (workspace_id, task_id) references tasks (workspace_id, id) on delete cascade
);

create index if not exists blocks_when_idx on time_blocks (workspace_id, starts_at);

-- Logged. Time spent, which is what gets invoiced.
create table if not exists time_entries (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  project_id   uuid,
  task_id      uuid,
  goal_id      uuid,
  minutes      int not null check (minutes > 0),
  note         text,
  entry_date   date not null default current_date,
  -- Logged against a project but not chargeable: a fix you absorbed, a
  -- call that overran. Recording it as zero minutes loses the truth about
  -- where the week went.
  billable     boolean not null default true,
  created_at   timestamptz not null default now(),

  unique (workspace_id, id),
  constraint entries_project_fk
    foreign key (workspace_id, project_id) references projects (workspace_id, id) on delete cascade,
  constraint entries_task_fk
    foreign key (workspace_id, task_id) references tasks (workspace_id, id) on delete set null (task_id)
);

create index if not exists entries_when_idx    on time_entries (workspace_id, entry_date);
create index if not exists entries_project_idx on time_entries (project_id, entry_date);

-- ============================================================
-- 5. NOTES, AND LEARNING
-- ============================================================
-- Three kinds, kept apart on purpose rather than merged into one list.
-- They answer different questions and are read at different times: a
-- meeting note is evidence, a development note is a plan, a personal note
-- is a thought you are not ready to act on.

create table if not exists notes (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  kind         text not null check (kind in ('personal', 'development', 'meeting')),
  project_id   uuid,
  client_id    uuid,
  title        text not null,
  body         text,
  -- A meeting note's two useful halves, separated because they are read
  -- separately: what was agreed, and what happens next. "We said we'd keep
  -- the warm palette" is the thing people argue about six weeks later.
  decisions    text,
  next_steps   text,
  met_at       timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  unique (workspace_id, id),
  -- A meeting was with somebody. A personal note was not.
  constraint note_shape check (
    (kind = 'meeting'  and (project_id is not null or client_id is not null)) or
    (kind = 'personal' and project_id is null and client_id is null) or
    (kind = 'development')
  ),
  constraint notes_project_fk
    foreign key (workspace_id, project_id) references projects (workspace_id, id) on delete cascade,
  constraint notes_client_fk
    foreign key (workspace_id, client_id) references clients (workspace_id, id) on delete cascade
);

create index if not exists notes_kind_idx    on notes (workspace_id, kind, created_at desc);
create index if not exists notes_project_idx on notes (project_id, created_at desc);

-- What you are learning, with hours against it. Work with no client, no
-- deadline and nobody chasing never happens unless it has an hour booked,
-- which is why a goal is a row and not a sentence in a note.
create table if not exists goals (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  -- Learning belongs to a discipline: you are getting better at design
  -- or at building, and the hours come out of those days.
  area_id      uuid,
  title        text not null,
  detail       text,
  target_hours numeric(6, 2) not null check (target_hours > 0),
  -- The month it belongs to, as its first day. A goal without a horizon is
  -- a wish, and the screen shows "DECEMBER GOAL".
  period_start date not null,
  achieved_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  unique (workspace_id, id),
  constraint goals_area_fk
    foreign key (workspace_id, area_id) references areas (workspace_id, id) on delete set null (area_id)
);

-- Added after goals exists, because blocks and entries are declared first
-- and a forward reference is not possible in one pass.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'blocks_goal_fk') then
    alter table time_blocks add constraint blocks_goal_fk
      foreign key (workspace_id, goal_id) references goals (workspace_id, id) on delete set null (goal_id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'entries_goal_fk') then
    alter table time_entries add constraint entries_goal_fk
      foreign key (workspace_id, goal_id) references goals (workspace_id, id) on delete set null (goal_id);
  end if;
end $$;

-- How long a day is, one row per weekday.
--
-- Rows rather than fourteen columns on settings, because the thing you
-- actually want to say is "Fridays are short" and "I do not work
-- Sundays", and those are values rather than schema. Monday is 1,
-- Sunday is 7, matching lib/dates.
create table if not exists working_days (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  weekday      int not null check (weekday between 1 and 7),
  -- The whole day, including the breaks in it.
  work_mins    int not null default 0 check (work_mins between 0 and 1440),
  -- Taken out of it. Lunch, the walk, the staring out of the window
  -- that is actually how the hard problem gets solved.
  break_mins   int not null default 0 check (break_mins between 0 and 1440),
  -- What this day is for. Null means it takes anything, which is also
  -- what makes the planner able to place work that belongs nowhere in
  -- particular.
  area_id      uuid,

  unique (workspace_id, id),
  unique (workspace_id, weekday),
  -- A day cannot be more break than day.
  constraint breaks_fit check (break_mins <= work_mins),
  constraint working_days_area_fk
    foreign key (workspace_id, area_id) references areas (workspace_id, id) on delete set null (area_id)
);

-- ============================================================
-- 6. TALKING TO A CLIENT
-- ============================================================
-- A conversation belongs to a client and usually to one of their
-- projects. Built for two sides from the start even though only one of
-- them has a screen today: retrofitting "who said this, and has the
-- other one read it" onto a table that assumed a single author is the
-- kind of change that rewrites every row.

create table if not exists conversations (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  client_id    uuid not null,
  -- Most threads are about a project. Some are about the relationship.
  project_id   uuid,
  subject      text not null,
  -- Denormalised so an inbox can be ordered without reading messages.
  -- The application maintains it; a trigger would do it better, and
  -- that is a change to make when something forgets rather than now.
  last_message_at timestamptz not null default now(),
  closed_at    timestamptz,
  created_at   timestamptz not null default now(),

  unique (workspace_id, id),
  constraint conversations_client_fk
    foreign key (workspace_id, client_id) references clients (workspace_id, id) on delete cascade,
  constraint conversations_project_fk
    foreign key (workspace_id, project_id) references projects (workspace_id, id) on delete set null (project_id)
);

create index if not exists conversations_recent_idx
  on conversations (workspace_id, last_message_at desc);

create table if not exists messages (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  conversation_id uuid not null,
  -- Which side, not which user id. What matters when reading a thread
  -- back is who was speaking, and a client whose account is revoked
  -- later should not take their half of the conversation with them.
  author          text not null check (author in ('owner', 'client')),
  author_name     text,
  body            text not null,
  -- Read state per side: "unread" means something different to each of
  -- them, and one column would have to lie to one of them.
  read_by_owner_at  timestamptz,
  read_by_client_at timestamptz,
  created_at      timestamptz not null default now(),

  unique (workspace_id, id),
  constraint messages_conversation_fk
    foreign key (workspace_id, conversation_id) references conversations (workspace_id, id) on delete cascade
);

create index if not exists messages_thread_idx on messages (conversation_id, created_at);
create index if not exists messages_unread_idx
  on messages (workspace_id) where read_by_owner_at is null;

-- ============================================================
-- 7. THE SOCIAL MEDIA PLAN
-- ============================================================
-- Planning, not publishing and not analytics. Nothing here talks to
-- LinkedIn, Instagram or Bluesky: a scheduled post is a reminder to post,
-- and the value is seeing the shape of the week and where the gaps are.

create table if not exists social_accounts (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  -- Free text rather than an enum: the list of places worth posting is not
  -- ours to fix, and a new one should be a row, not a migration.
  platform     text not null,
  handle       text,
  order_index  int not null default 0,
  created_at   timestamptz not null default now(),

  unique (workspace_id, id)
);

-- An expression, so it is an index rather than a table constraint:
-- "LinkedIn" and "linkedin" are the same tab.
create unique index if not exists social_platform_key
  on social_accounts (workspace_id, lower(platform));

create table if not exists social_posts (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  account_id   uuid not null,
  title        text not null,
  body         text,
  format       text not null default 'text'
                 check (format in ('text', 'image', 'carousel', 'video', 'link')),
  status       text not null default 'draft'
                 check (status in ('idea', 'draft', 'scheduled', 'posted')),
  -- When you intend to post it. Nothing fires at this time; it is what the
  -- planner draws and what makes an empty Thursday visible.
  planned_for  timestamptz,
  posted_at    timestamptz,
  project_id   uuid,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  unique (workspace_id, id),
  constraint scheduled_needs_a_date check (
    (status in ('scheduled', 'posted') and planned_for is not null) or
    (status in ('idea', 'draft'))
  ),
  constraint posts_account_fk
    foreign key (workspace_id, account_id) references social_accounts (workspace_id, id) on delete cascade,
  -- Showing your work usually means showing a project's work.
  constraint posts_project_fk
    foreign key (workspace_id, project_id) references projects (workspace_id, id) on delete set null (project_id)
);

create index if not exists posts_planned_idx on social_posts (workspace_id, planned_for);

-- ============================================================
-- 8. MONEY
-- ============================================================

create table if not exists workspace_settings (
  workspace_id   uuid primary key references workspaces (id) on delete cascade,
  business_name  text not null,
  trading_as     text,
  email          text,
  phone          text,
  website        text,
  address        text,
  vat_number     text,
  company_number text,
  bank_name      text,
  account_name   text,
  account_number text,
  sort_code      text,
  payment_terms  text,
  invoice_footer text,
  logo_url       text,
  -- Stored as a literal, not a token. An invoice prints, and a token
  -- resolves against the viewer's theme, so the same invoice would come
  -- out differently for the freelancer and for their client.
  brand_colour   text not null default '#5850E8',
  -- Everybody's first invoice is number one, so the prefix is branding
  -- rather than identity: "HF" gives HF-0001.
  invoice_prefix text,
  currency       text not null default 'GBP',
  -- What not to spend. A running figure, not a transfer: Enyn has no
  -- business touching anyone's bank, but telling someone what a £3,600
  -- payment actually leaves them is most of the value.
  tax_set_aside_pct numeric(5, 2) not null default 25 check (tax_set_aside_pct >= 0 and tax_set_aside_pct <= 100),
  updated_at     timestamptz not null default now()
);

-- The step before an invoice, and the reason the pipeline is visible at
-- all: work you might get is still work.
create table if not exists quotes (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  client_id    uuid not null,
  project_id   uuid,
  number       text not null,
  title        text not null,
  body         text,
  amount       numeric(10, 2) not null default 0,
  status       text not null default 'draft'
                 check (status in ('draft', 'sent', 'accepted', 'declined', 'expired')),
  valid_until  date,
  sent_at      timestamptz,
  decided_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  unique (workspace_id, id),
  unique (workspace_id, number),
  constraint quotes_client_fk
    foreign key (workspace_id, client_id) references clients (workspace_id, id) on delete cascade,
  constraint quotes_project_fk
    foreign key (workspace_id, project_id) references projects (workspace_id, id) on delete set null (project_id)
);

create table if not exists invoices (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  client_id    uuid not null,
  project_id   uuid,
  -- An invoice can bill a milestone: "design phase, on completion" is how
  -- most of this work is actually paid for.
  milestone_id uuid,
  number       text not null,
  amount       numeric(10, 2) not null default 0,
  tax_amount   numeric(10, 2) not null default 0,
  status       text not null default 'draft'
                 check (status in ('draft', 'sent', 'paid', 'written_off')),
  issue_date   date,
  due_date     date,
  paid_date    date,
  notes        text,
  -- Chasing. The whole reason Finances is worth building: an invoice that
  -- is late says so, and remembers how often it has nudged.
  last_chased_at timestamptz,
  chase_count    int not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  unique (workspace_id, id),
  unique (workspace_id, number),
  -- 'overdue' is not a status: it is a date and today. Storing it means
  -- something has to run to keep it true, and whatever that is will one
  -- day not run.
  constraint paid_has_a_date check (
    (status = 'paid' and paid_date is not null) or (status <> 'paid')
  ),
  constraint invoices_client_fk
    foreign key (workspace_id, client_id) references clients (workspace_id, id) on delete cascade,
  constraint invoices_project_fk
    foreign key (workspace_id, project_id) references projects (workspace_id, id) on delete set null (project_id),
  constraint invoices_milestone_fk
    foreign key (workspace_id, milestone_id) references milestones (workspace_id, id) on delete set null (milestone_id)
);

create index if not exists invoices_owed_idx on invoices (workspace_id, due_date) where status = 'sent';

create table if not exists invoice_line_items (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  invoice_id   uuid not null,
  description  text not null,
  quantity     numeric(10, 2) not null default 1,
  unit_price   numeric(10, 2) not null default 0,
  -- Stored, not computed on read: an invoice is a document, and a line
  -- that recalculates after it was sent is a different document.
  line_total   numeric(10, 2) not null default 0,
  order_index  int not null default 0,
  created_at   timestamptz not null default now(),

  unique (workspace_id, id),
  constraint line_items_invoice_fk
    foreign key (workspace_id, invoice_id) references invoices (workspace_id, id) on delete cascade
);

create index if not exists line_items_invoice_idx on invoice_line_items (invoice_id, order_index);

create table if not exists expenses (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null default public.auth_workspace_id() references workspaces (id) on delete cascade,
  description  text not null,
  supplier     text,
  category     text not null default 'software',
  amount       numeric(10, 2) not null,
  spent_on     date not null default current_date,
  -- The receipt is the point. An expense without one is a number you
  -- cannot defend in January.
  receipt_path text,
  recurring    text check (recurring in ('monthly', 'yearly')),
  project_id   uuid,
  created_at   timestamptz not null default now(),

  unique (workspace_id, id),
  constraint expenses_project_fk
    foreign key (workspace_id, project_id) references projects (workspace_id, id) on delete set null (project_id)
);

create index if not exists expenses_when_idx on expenses (workspace_id, spent_on desc);

-- ============================================================
-- 8b. KEYS AND SEEDS FOR A DATABASE THAT PREDATES THEM
-- ============================================================
-- The columns themselves went in at section 0, before anything could
-- index them. What is left is the work that needs the tables above to
-- exist first: the keys that point at `areas`, and giving a workspace
-- the areas and the week it was created without.

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'tasks_area_fk') then
    alter table tasks add constraint tasks_area_fk
      foreign key (workspace_id, area_id) references areas (workspace_id, id)
      on delete set null (area_id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'projects_area_fk') then
    alter table projects add constraint projects_area_fk
      foreign key (workspace_id, area_id) references areas (workspace_id, id)
      on delete set null (area_id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'goals_area_fk') then
    alter table goals add constraint goals_area_fk
      foreign key (workspace_id, area_id) references areas (workspace_id, id)
      on delete set null (area_id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'working_days_area_fk') then
    alter table working_days add constraint working_days_area_fk
      foreign key (workspace_id, area_id) references areas (workspace_id, id)
      on delete set null (area_id);
  end if;
end $$;

-- Give an existing workspace the areas and the week it was created
-- without, so a database that predates them is not left with a
-- planner that has nothing to plan against.
do $$
declare w record;
begin
  for w in select id from workspaces loop
    insert into areas (workspace_id, key, name, order_index)
    select w.id, a.key, a.name, a.ord
    from (values ('design', 'Design', 1), ('development', 'Development', 2),
                 ('admin', 'Admin', 3)) as a(key, name, ord)
    on conflict (workspace_id, key) do nothing;

    insert into working_days (workspace_id, weekday, work_mins, break_mins, area_id)
    select w.id, d.n, d.work, d.brk,
           (select id from areas a where a.workspace_id = w.id and a.key = d.area)
    from (values (1, 420, 60, 'design'), (2, 420, 60, 'design'),
                 (3, 420, 60, 'development'), (4, 420, 60, 'development'),
                 (5, 420, 60, 'admin'), (6, 0, 0, null), (7, 0, 0, null))
         as d(n, work, brk, area)
    on conflict (workspace_id, weekday) do nothing;

    -- The insert above does nothing for a workspace whose days already
    -- exist, which leaves every one of them set to "anything" and the
    -- areas doing no work at all. So give the default week to a
    -- workspace that has never assigned one — and only then, because
    -- overwriting a week somebody chose, on every re-run of this file,
    -- would be the worse of the two mistakes by a long way.
    if not exists (
      select 1 from working_days d
      where d.workspace_id = w.id and d.area_id is not null
    ) then
      update working_days d set area_id = (
        select a.id from areas a
        where a.workspace_id = w.id
          and a.key = (array['design', 'design', 'development',
                             'development', 'admin'])[d.weekday]
      )
      where d.workspace_id = w.id and d.weekday between 1 and 5;
    end if;
  end loop;
end $$;

-- ============================================================
-- 9. THE BOUNDARY
-- ============================================================

-- Nothing is readable by the anon key. It ships in the browser bundle, so
-- a request is privileged because of the session riding with it, never
-- because of that key.
revoke all on all tables in schema public from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- Supabase's own default is to grant every new object in `public` to
-- anon, which quietly undoes the line above for anything created after
-- it — a view at the end of this file, or a table added next month.
-- Revoking the default is a change to how the project behaves outside
-- this file, and it is the right one: nothing in Enyn is anon-readable,
-- and a boundary that only holds for objects that already existed is
-- not a boundary.
alter default privileges in schema public revoke all on tables from anon;

-- FORCE, not merely ENABLE. Without it the table owner bypasses its own
-- policies, which is how a table ends up protected from everyone except
-- the connection the application actually uses.
do $$
declare t text;
begin
  for t in
    select tablename from pg_tables
    where schemaname = 'public' and tablename not like 'pg_%'
  loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force  row level security', t);
  end loop;
end $$;

-- --- Who you are -------------------------------------------------------

drop policy if exists workspace_read on workspaces;
create policy workspace_read on workspaces for select
  using (id in (select workspace_id from memberships where user_id = auth.uid()));

drop policy if exists workspace_write on workspaces;
create policy workspace_write on workspaces for update
  using      (id in (select public.auth_workspace_ids()))
  with check (id in (select public.auth_workspace_ids()));

-- Both of these reach memberships through a definer function rather than
-- selecting from it directly. A FOR ALL policy's USING clause applies to
-- SELECT as well, so a write policy that reads its own table makes the
-- table unreadable — see the note in section 2.
drop policy if exists membership_read on memberships;
create policy membership_read on memberships for select
  using (user_id = auth.uid() or workspace_id in (select public.auth_workspace_ids()));

drop policy if exists membership_write on memberships;
create policy membership_write on memberships for all
  using      (workspace_id in (select public.auth_workspace_ids()))
  with check (workspace_id in (select public.auth_workspace_ids()));

-- --- Everything else ---------------------------------------------------
--
-- One rule, applied to every workspace-scoped table: you reach a row if
-- you own the workspace it belongs to. Written as a loop rather than
-- thirty near-identical policies, because thirty copies is thirty chances
-- for one of them to be subtly different, and the different one is the
-- leak.
--
-- The client portal will add a second, narrower branch to some of these —
-- a client reading their own project's rows, and inserting on exactly
-- three tables. auth_client_ids() above exists for that and is unused
-- until then: there is deliberately no client path into anything yet.

do $$
declare t text;
begin
  foreach t in array array[
    'clients', 'areas', 'stages', 'projects', 'milestones', 'tasks', 'files',
    'time_blocks', 'time_entries', 'notes', 'goals',
    'social_accounts', 'social_posts', 'conversations', 'messages',
    'working_days',
    'workspace_settings', 'quotes', 'invoices', 'invoice_line_items', 'expenses'
  ]
  loop
    execute format('drop policy if exists %I on %I', t || '_owner', t);
    execute format(
      'create policy %I on %I for all
         using      (workspace_id in (select public.auth_workspace_ids()))
         with check (workspace_id in (select public.auth_workspace_ids()))',
      t || '_owner', t);
  end loop;
end $$;

-- ============================================================
-- 10. STARTING A WORKSPACE
-- ============================================================
-- There is no sign-up flow yet, so the first workspace is created by hand.
-- A function rather than a page of INSERTs with UUIDs pasted between them:
-- the difference between a step you can follow and one you can get wrong.
-- Idempotent — running it twice gives the same workspace back.
--
--   select public.bootstrap_workspace('Jorvik Web Dev', 'jwd',
--                                     'hannah@jorvikweb.dev', 'HF');

/**
 * Everything a workspace needs to exist: the workspace, its owner, its
 * settings row, its four stages and a few social tabs.
 *
 * Takes a user id rather than an email so it can be called from the
 * trigger below, where the account is being created in the same
 * statement and cannot be looked up yet.
 */
create or replace function public.provision_workspace(
  uid      uuid,
  ws_name  text,
  ws_slug  text,
  prefix   text default null
)
returns uuid
language plpgsql volatile security definer
set search_path = public
as $$
declare
  new_ws    uuid;
  -- Not called `slug`: a variable with a column's name makes every
  -- mention of it ambiguous, and PL/pgSQL says so at run time rather
  -- than when the function is created.
  base      text := lower(regexp_replace(coalesce(nullif(ws_slug, ''), 'studio'), '[^a-z0-9]+', '-', 'gi'));
  candidate text;
  n         int := 1;
begin
  candidate := base;
  -- Somebody else may already be "alex". Take the next one that is
  -- free rather than failing a sign-up over a name nobody chose.
  while exists (select 1 from workspaces w where w.slug = candidate) loop
    n := n + 1;
    candidate := base || '-' || n;
  end loop;

  insert into workspaces (name, slug) values (ws_name, candidate)
  returning id into new_ws;

  insert into memberships (user_id, workspace_id, role)
  values (uid, new_ws, 'owner')
  on conflict (user_id, workspace_id) do nothing;

  insert into workspace_settings (workspace_id, business_name, invoice_prefix)
  values (new_ws, ws_name, prefix)
  on conflict (workspace_id) do nothing;

  -- The four stages. Rows, so they can be renamed; seeded, so no
  -- project is ever created against an empty list.
  insert into stages (workspace_id, key, name, order_index)
  select new_ws, s.key, s.name, s.ord
  from (values
    ('discovery', 'Discovery', 1),
    ('design',    'Design',    2),
    ('build',     'Build',     3),
    ('handover',  'Handover',  4)
  ) as s(key, name, ord)
  on conflict (workspace_id, key) do nothing;

  insert into social_accounts (workspace_id, platform, order_index)
  select new_ws, p.name, p.ord
  from (values ('LinkedIn', 1), ('Instagram', 2), ('Bluesky', 3)) as p(name, ord);

  insert into areas (workspace_id, key, name, order_index)
  select new_ws, a.key, a.name, a.ord
  from (values ('design', 'Design', 1),
               ('development', 'Development', 2),
               ('admin', 'Admin', 3)) as a(key, name, ord)
  on conflict (workspace_id, key) do nothing;

  -- Seven hours with an hour of breaks in it, Monday to Friday, and
  -- nothing at the weekend. Design early in the week, building in the
  -- middle, admin on Friday — a guess, and every part of it is yours
  -- to change in Settings.
  insert into working_days (workspace_id, weekday, work_mins, break_mins, area_id)
  select new_ws, d.n, d.work, d.brk,
         (select id from areas a where a.workspace_id = new_ws and a.key = d.area)
  from (values (1, 420, 60, 'design'), (2, 420, 60, 'design'),
               (3, 420, 60, 'development'), (4, 420, 60, 'development'),
               (5, 420, 60, 'admin'), (6, 0, 0, null), (7, 0, 0, null))
       as d(n, work, brk, area)
  on conflict (workspace_id, weekday) do nothing;

  return new_ws;
end $$;

/**
 * The first workspace, by hand.
 *
 * Still here for the runbook and for anyone whose account existed
 * before the trigger did. Idempotent: running it twice gives the same
 * workspace back rather than a second one.
 *
 *   select public.bootstrap_workspace('Jorvik Web Dev', 'jwd',
 *                                     'hannah@jorvikweb.dev', 'HF');
 */
create or replace function public.bootstrap_workspace(
  ws_name     text,
  ws_slug     text,
  owner_email text,
  prefix      text default null
)
returns uuid
language plpgsql volatile security definer
set search_path = public, auth
as $$
declare
  uid    uuid;
  new_ws uuid;
begin
  select id into uid from auth.users where lower(email) = lower(owner_email);
  if uid is null then
    raise exception
      'No Supabase Auth user for %. Create one first (Authentication → Users → Add user), then run this again.',
      owner_email;
  end if;

  select id into new_ws from workspaces where slug = lower(ws_slug);
  if new_ws is not null then
    -- Already there, most likely made by the trigger when the account
    -- was created. Take the name and prefix from the caller, who has
    -- said them out loud, over the ones guessed from an address.
    update workspaces set name = ws_name where id = new_ws;
    update workspace_settings
       set business_name = ws_name,
           invoice_prefix = coalesce(prefix, invoice_prefix)
     where workspace_id = new_ws;

    insert into memberships (user_id, workspace_id, role)
    values (uid, new_ws, 'owner')
    on conflict (user_id, workspace_id) do nothing;
    return new_ws;
  end if;

  return public.provision_workspace(uid, ws_name, ws_slug, prefix);
end $$;

/**
 * A workspace for every new account, made by the database.
 *
 * In the application this would be one more thing a sign-up path could
 * forget — and there are several ways in: the form, an invite, a
 * provider later. A trigger cannot be gone round. Somebody who signs
 * up gets somewhere to stand before their first request arrives.
 *
 * It never raises: a failure here would make the account itself fail
 * to create, and "your sign-up broke because your studio could not be
 * named" is not a thing anyone should see. A workspace that is somehow
 * missing can be made by hand with bootstrap_workspace().
 */
create or replace function public.handle_new_user()
returns trigger
language plpgsql volatile security definer
set search_path = public
as $$
declare
  local_part text := split_part(coalesce(new.email, 'studio'), '@', 1);
begin
  if exists (select 1 from memberships m where m.user_id = new.id) then
    return new;
  end if;

  perform public.provision_workspace(
    new.id,
    initcap(replace(local_part, '.', ' ')),
    local_part,
    upper(left(regexp_replace(local_part, '[^a-z]', '', 'gi'), 2))
  );
  return new;
exception when others then
  raise warning 'could not provision a workspace for %: %', new.email, sqlerrm;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke all on function public.provision_workspace(uuid, text, text, text)
  from public, anon, authenticated;
revoke all on function public.bootstrap_workspace(text, text, text, text)
  from public, anon, authenticated;

-- ============================================================
-- 11. IS IT ACTUALLY RIGHT?
-- ============================================================
-- select * from public.enyn_health;  -- every row should read 'ok'

-- Dropped rather than replaced: `create or replace view` cannot rename
-- a column, and the first version of this file called the first one
-- `check`. Nothing selects from this view except a person at a prompt,
-- so there is nothing to break by rebuilding it.
drop view if exists public.enyn_health;

create view public.enyn_health as
select 'a workspace exists' as what,
       case when count(*) > 0 then 'ok'
            else 'NONE — run bootstrap_workspace()' end as status
  from workspaces
union all
select 'every workspace has an owner',
       case when not exists (
         select 1 from workspaces w
         where not exists (select 1 from memberships m
                           where m.workspace_id = w.id and m.role = 'owner')
       ) then 'ok' else 'a workspace has no owner' end
union all
select 'every workspace has its four stages',
       case when not exists (
         select 1 from workspaces w
         where (select count(*) from stages s where s.workspace_id = w.id) <> 4
       ) then 'ok' else 'a workspace is missing stages' end
union all
select 'every workspace has its three areas',
       case when not exists (
         select 1 from workspaces w
         where (select count(*) from areas a where a.workspace_id = w.id) = 0
       ) then 'ok' else 'a workspace has no areas — the planner has nothing to sort by' end
union all
select 'every workspace has a seven-day week',
       case when not exists (
         select 1 from workspaces w
         where (select count(*) from working_days d where d.workspace_id = w.id) <> 7
       ) then 'ok' else 'a workspace is missing working days — the schedule will read as all days off' end
union all
select 'RLS forced on every public table',
       case when not exists (
         select 1 from pg_class c
         join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relkind = 'r'
           and c.relname not like 'pg_%'
           and (c.relrowsecurity = false or c.relforcerowsecurity = false)
       ) then 'ok' else 'a table is missing RLS' end
union all
select 'every workspace-scoped table has a policy',
       case when not exists (
         select 1 from pg_class c
         join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relkind = 'r'
           and c.relname not like 'pg_%'
           and not exists (select 1 from pg_policies p
                           where p.schemaname = 'public' and p.tablename = c.relname)
       ) then 'ok' else 'a table has RLS and no policy — it is readable by nobody' end
union all
select 'anon can read nothing',
       case when not exists (
         select 1 from information_schema.role_table_grants
         where grantee = 'anon' and table_schema = 'public'
       ) then 'ok' else 'anon still has grants' end;

-- Explicitly, and not only by the default revoked above: that default
-- belongs to whichever role runs this file, and a database restored or
-- created by another one would hand this view to anon while reporting
-- that nothing is readable. A health check that can lie about itself is
-- the worst one to have.
revoke all on public.enyn_health from anon;

-- And run it, because every migration in here ends with something that
-- proves it worked. Two runs in a row ended "Success. No rows returned"
-- while the database was in a state this view would have objected to,
-- and both times it took a separately pasted query to find out. The
-- file that changes the database is the right place to check it.
--
-- Every row should read 'ok'.
select * from public.enyn_health;
