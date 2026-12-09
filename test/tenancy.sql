-- Does the boundary hold?
--
-- Two workspaces, two people, and a set of things the second person must
-- not be able to do. Run against a local database after shim.sql and
-- schema.sql. Any failure raises and stops the run.
--
-- These are the tests worth having: every one of them is a bug that was
-- actually shipped at some point in the system Enyn replaces.

\set ON_ERROR_STOP on
set client_min_messages = notice;

create or replace function test_eq(got anyelement, want anyelement, what text)
returns void language plpgsql as $$
begin
  if got is distinct from want then
    raise exception 'FAIL: % — got %, wanted %', what, got, want;
  end if;
  raise notice 'ok: %', what;
end $$;

create or replace function test_refused(stmt text, what text)
returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    raise notice 'ok: % (%)', what, sqlstate;
    return;
  end;
  raise exception 'FAIL: % — the statement was allowed', what;
end $$;

-- --- Two people, two workspaces ---------------------------------------
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'ada@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'grace@example.com')
on conflict do nothing;

select public.bootstrap_workspace('Ada Studio',   'ada',   'ada@example.com',   'AS');
select public.bootstrap_workspace('Grace Studio', 'grace', 'grace@example.com', 'GS');

-- --- Ada fills her workspace ------------------------------------------
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

-- Note what is NOT being passed: no workspace_id anywhere. The column
-- default resolves it from the session. A route that forgets still writes
-- a correctly owned row.
insert into clients (name, email) values ('Forma', 'mia@forma.studio');
insert into projects (client_id, name, stage_id)
  select c.id, 'Forma website', s.id from clients c, stages s
  where c.name = 'Forma' and s.key = 'design';
insert into milestones (project_id, stage_id, name)
  select p.id, p.stage_id, 'Homepage' from projects p where p.name = 'Forma website';
insert into tasks (project_id, milestone_id, title, status, blocked_at, blocked_on)
  select p.id, m.id, 'Finalise homepage designs', 'blocked', now() - interval '9 days', 'client'
  from projects p join milestones m on m.project_id = p.id where p.name = 'Forma website';

select test_eq((select count(*)::int from clients),  1, 'Ada sees her one client');
select test_eq((select count(*)::int from projects), 1, 'Ada sees her one project');
select test_eq((select workspace_id from clients limit 1),
               (select id from workspaces where slug = 'ada'),
               'the default filled workspace_id in without being asked');

-- --- Grace sees none of it --------------------------------------------
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);

select test_eq((select count(*)::int from clients),       0, 'Grace sees none of Ada''s clients');
select test_eq((select count(*)::int from projects),      0, 'Grace sees none of Ada''s projects');
select test_eq((select count(*)::int from milestones),    0, 'Grace sees none of Ada''s milestones');
select test_eq((select count(*)::int from tasks),         0, 'Grace sees none of Ada''s tasks');
select test_eq((select count(*)::int from workspaces),    1, 'Grace sees only her own workspace');
select test_eq((select count(*)::int from memberships),   1, 'Grace sees only her own membership');

-- Not found beats forbidden: an update that matches nothing is not an
-- error, it is zero rows. Grace cannot tell whether the row exists.
with gone as (update clients set name = 'mine now' where name = 'Forma' returning 1)
select test_eq((select count(*)::int from gone), 0, 'Grace cannot rename Ada''s client');

-- --- The row that belongs to two workspaces ---------------------------
-- The composite key's whole job. Grace carries her own workspace_id and
-- points at Ada's project: nothing leaks, but the row would belong to two
-- tenants at once, and that must be unwritable rather than merely unwritten.
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
create temp table ada_ids as select (select id from projects where name = 'Forma website') as project_id;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);

select test_refused(
  format('insert into tasks (project_id, title) values (%L, ''stolen'')',
         (select project_id from ada_ids)),
  'a task cannot point at another workspace''s project');

select test_refused(
  format('insert into milestones (project_id, stage_id, name) select %L, s.id, ''stolen'' from stages s limit 1',
         (select project_id from ada_ids)),
  'a milestone cannot point at another workspace''s project');

-- --- Writing into someone else's workspace ----------------------------
select test_refused(
  format('insert into clients (workspace_id, name) values (%L, ''smuggled'')',
         (select id from workspaces where slug = 'ada')),
  'a client cannot be inserted into another workspace');

-- --- The shapes the database refuses ----------------------------------
reset role;
select test_refused(
  'insert into memberships (user_id, workspace_id, role) values
     (''22222222-2222-2222-2222-222222222222'',
      (select id from workspaces where slug = ''grace''), ''client'')',
  'a client membership with no client is refused');

select test_refused(
  format('insert into tasks (workspace_id, title, status) values (%L, ''x'', ''blocked'')',
         (select id from workspaces where slug = 'ada')),
  'a blocked task with no blocked_at is refused');

select test_refused(
  format('insert into notes (workspace_id, kind, title) values (%L, ''meeting'', ''x'')',
         (select id from workspaces where slug = 'ada')),
  'a meeting note attached to nobody is refused');

select test_refused(
  format('insert into time_blocks (workspace_id, title, starts_at, ends_at)
          values (%L, ''x'', now(), now() - interval ''1 hour'')',
         (select id from workspaces where slug = 'ada')),
  'a block that ends before it starts is refused');

select test_refused(
  format('insert into files (workspace_id, project_id, name)
          select %L, p.id, ''x'' from projects p limit 1',
         (select id from workspaces where slug = 'ada')),
  'a file with neither a path nor a link is refused');

-- --- Anon --------------------------------------------------------------
set role anon;
select test_refused('select count(*) from clients', 'anon cannot read clients');
select test_refused('select count(*) from invoices', 'anon cannot read invoices');
reset role;

-- --- And the health view -----------------------------------------------
select test_eq((select count(*)::int from public.enyn_health where status <> 'ok'),
               0, 'every health check reads ok');

-- --- Deleting a parent ---------------------------------------------
-- A composite key with ON DELETE SET NULL nulls every column in the key
-- unless it is told which one — including workspace_id, which is NOT
-- NULL. The failure reads like a constraint bug and is really a missing
-- column list: deleting a project that had an invoice on it simply
-- refused. Found by seeding twice.
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

insert into invoices (client_id, project_id, number, amount, status, due_date)
select c.id, p.id, 'AS-0001', 1200, 'sent', current_date + 7
from clients c, projects p
where c.name = 'Forma' and p.name = 'Forma website';

delete from projects where name = 'Forma website';

select test_eq((select count(*)::int from invoices where number = 'AS-0001'),
               1, 'deleting a project keeps its invoice');
select test_eq((select project_id from invoices where number = 'AS-0001'),
               null::uuid, 'the invoice is detached from the project');
select test_eq((select count(*)::int from invoices where workspace_id is null),
               0, 'and it still belongs to the workspace');
select test_eq((select count(*)::int from tasks),
               0, 'the project''s own tasks go with it');

-- --- A new account gets somewhere to stand ---------------------------
-- The trigger on auth.users. Signing up is not one path — a form, an
-- invite, a provider later — so provisioning lives where none of them
-- can skip it.
reset role;

insert into auth.users (id, email)
values ('33333333-3333-3333-3333-333333333333', 'Jean.Bartik@example.com');

select test_eq(
  (select count(*)::int from memberships
   where user_id = '33333333-3333-3333-3333-333333333333' and role = 'owner'),
  1, 'signing up creates a workspace and makes you its owner');

select test_eq(
  (select count(*)::int from stages s
   join memberships m on m.workspace_id = s.workspace_id
   where m.user_id = '33333333-3333-3333-3333-333333333333'),
  4, 'and the new workspace has its four stages');

select test_eq(
  (select w.slug from workspaces w
   join memberships m on m.workspace_id = w.id
   where m.user_id = '33333333-3333-3333-3333-333333333333'),
  'jean-bartik', 'the slug comes from the address, lowercased');

-- Two people whose addresses differ only by domain want the same slug.
insert into auth.users (id, email)
values ('44444444-4444-4444-4444-444444444444', 'jean.bartik@eniac.org');

select test_eq(
  (select w.slug from workspaces w
   join memberships m on m.workspace_id = w.id
   where m.user_id = '44444444-4444-4444-4444-444444444444'),
  'jean-bartik-2', 'and the second one gets the next free slug');

-- An account that somehow cannot be provisioned must still be created:
-- failing a sign-up because a studio could not be named is worse than
-- having no studio yet.
select test_eq(
  (select count(*)::int from auth.users where email ilike '%bartik%'),
  2, 'both accounts exist');

-- Running bootstrap_workspace over a workspace the trigger already made
-- renames it rather than making a second one. "Jean Bartik" guessed
-- from an address loses to a name somebody typed.
select public.bootstrap_workspace('Bartik Studio', 'jean-bartik',
                                  'Jean.Bartik@example.com', 'JB');

select test_eq((select name from workspaces where slug = 'jean-bartik'),
               'Bartik Studio', 'a name you typed beats one guessed from your email');
select test_eq((select count(*)::int from workspaces where slug like 'jean-bartik%'),
               2, 'and it did not make a third workspace');

-- --- The studio's own shelf ------------------------------------------
-- A file with no project is the studio's: a contract, an insurance
-- certificate. It must be writable, and it must be invisible to a
-- client — not because a route remembers, but because "one of your
-- projects" can never match a project that is not there.
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

insert into files (name, description, storage_path, expires_on)
values ('Professional indemnity 2027.pdf', 'Renews in June',
        'studio/pi-2027.pdf', current_date + 180);

select test_eq((select count(*)::int from files where project_id is null),
               1, 'a file can belong to the studio and no project');

-- Needs a milestone to point at, and the delete test above took Ada's
-- only project with it. An insert that matches no rows raises nothing,
-- which would pass this test for entirely the wrong reason.
insert into clients (name) values ('Shelf Test');
insert into projects (client_id, name)
  select c.id, 'Shelf project' from clients c where c.name = 'Shelf Test';
insert into milestones (project_id, stage_id, name)
  select p.id, s.id, 'Shelf milestone'
  from projects p, stages s where p.name = 'Shelf project' and s.key = 'design';

select test_refused(
  format('insert into files (name, storage_path, milestone_id) values (''x'', ''y'', %L)',
         (select id from milestones where name = 'Shelf milestone')),
  'a file filed under a milestone but no project is refused');

select test_eq((select count(*)::int from files where expires_on is not null),
               1, 'and it can say when it stops being true');

-- --- A working week -------------------------------------------------
-- As nobody in particular: the block above left us signed in as Ada,
-- and Ada cannot see another workspace's week — which is the point of
-- every other test in this file, and makes this one fail for a reason
-- that has nothing to do with what it is checking.
reset role;

-- Seven rows per workspace, created with it. The planner reads them to
-- decide whether a day can hold what is due on it, so a workspace
-- without them has no opinion about any day.
select test_eq(
  (select count(*)::int from working_days w
   join memberships m on m.workspace_id = w.workspace_id
   where m.user_id = '33333333-3333-3333-3333-333333333333'),
  7, 'a new workspace gets a working week');

select test_refused(
  'insert into working_days (weekday, work_mins, break_mins) values (1, 60, 120)',
  'a day cannot be more break than day');

select test_refused(
  'insert into working_days (weekday, work_mins) values (9, 60)',
  'and there is no ninth day');

select test_refused(
  format('insert into tasks (workspace_id, title, estimate_mins) values (%L, ''x'', 0)',
         (select id from workspaces where slug = 'ada')),
  'a task that takes no time is not an estimate');
