-- ============================================================
-- ENYN — SOMETHING TO LOOK AT
-- ============================================================
-- Three clients, three projects at three different stages, with three
-- different money situations: one paying on time, one overdue, one on a
-- retainer. Enough to tell whether a screen works, which an empty
-- database cannot.
--
-- Two steps, and the first is easy to miss: running this file only
-- DEFINES the function. Nothing happens until you call it.
--
--   1. run this whole file in the SQL editor (after schema.sql)
--   2. select public.seed_demo('you@example.com');
--
-- "function public.seed_demo(unknown) does not exist" means step 1 has
-- not happened.
--
-- Idempotent — it clears its own rows first, so running it again gives
-- you the same three projects rather than nine. It only ever touches the
-- workspace of the email you pass, and it refuses one that already has
-- real-looking data unless you ask twice.

create or replace function public.seed_demo(owner_email text, force boolean default false)
returns text
language plpgsql volatile security definer
set search_path = public, auth
as $$
declare
  ws        uuid;
  uid       uuid;
  c_forma   uuid; c_luma uuid;
  p_forma   uuid; p_luma uuid; p_dev uuid;
  s_disc    uuid; s_des uuid; s_build uuid; s_hand uuid;
  a_des     uuid; a_dev uuid; a_adm uuid;
  m_id      uuid;
  inv       uuid;
  g_dev     uuid;
  conv      uuid;
  monday    date := date_trunc('week', current_date)::date;
begin
  select u.id into uid from auth.users u where lower(u.email) = lower(owner_email);
  if uid is null then
    raise exception 'No auth user for %', owner_email;
  end if;

  select m.workspace_id into ws from memberships m
  where m.user_id = uid and m.role = 'owner' limit 1;
  if ws is null then
    raise exception 'No workspace for % — run bootstrap_workspace() first', owner_email;
  end if;

  -- Refuse to trample anything that is not ours. A seed that can delete
  -- real work is a seed nobody should run twice.
  if not force and exists (
    select 1 from clients
    where workspace_id = ws and name not in ('Forma', 'Orbit', 'Luma Studio')
  ) then
    return 'This workspace has clients that are not demo data. Nothing changed. '
         || 'Pass force => true if you are sure.';
  end if;

  -- Clients take their projects, milestones, tasks, files and invoices
  -- with them. What they do not take is anything that belongs to no
  -- project — the development block, the admin task, the personal note —
  -- so those go explicitly, or a second run leaves two of each.
  -- 'Orbit' is not seeded any more but is still named here: a database
  -- seeded by an older version of this file has one, and leaving it
  -- would quietly turn three demo projects into four.
  delete from clients where workspace_id = ws and name in ('Forma', 'Orbit', 'Luma Studio');
  -- Your own work has no client to cascade from, so it goes by name.
  delete from projects where workspace_id = ws and client_id is null;
  delete from conversations where workspace_id = ws;
  delete from time_blocks where workspace_id = ws;
  delete from time_entries where workspace_id = ws;
  delete from tasks where workspace_id = ws;
  delete from expenses where workspace_id = ws;
  delete from notes where workspace_id = ws and kind in ('personal', 'development');
  delete from goals where workspace_id = ws;
  delete from social_posts where workspace_id = ws;

  select id into s_disc  from stages where workspace_id = ws and key = 'discovery';
  select id into s_des   from stages where workspace_id = ws and key = 'design';
  select id into s_build from stages where workspace_id = ws and key = 'build';
  select id into s_hand  from stages where workspace_id = ws and key = 'handover';

  -- A task's area decides which day it lands on, so the demo is only
  -- worth looking at if the three areas are spread across the work.
  select id into a_des from areas where workspace_id = ws and key = 'design';
  select id into a_dev from areas where workspace_id = ws and key = 'development';
  select id into a_adm from areas where workspace_id = ws and key = 'admin';

  -- --- The people -----------------------------------------------------
  -- Every column filled, including the ones that are easy to leave out:
  -- a client record with holes in it tells you nothing about how the
  -- screen handles a full one.
  insert into clients (workspace_id, name, company, contact_name, email, phone, website,
                       time_zone, hours_from, hours_to, notes)
  values (ws, 'Forma', 'Forma Studio Ltd', 'Mia Chen', 'mia@forma.studio',
          '+44 7700 900412', 'forma.studio', 'Europe/London', '09:00', '17:00',
          E'Prefers email to calls. Sign-off goes through Mia, never the wider team.\n'
          'Invoices must quote PO numbers or accounts bounce them back.')
  returning id into c_forma;

  insert into clients (workspace_id, name, company, contact_name, email, phone, website,
                       time_zone, hours_from, hours_to, notes)
  values (ws, 'Luma Studio', 'Luma', 'Ada Shah', 'hello@luma.studio',
          '+44 7700 900188', 'luma.studio', 'Europe/London', '10:00', '16:00',
          E'On a retainer: eight hours a month, and she will ask what is left.\n'
          'Half days on Fridays — do not expect an answer after midday.')
  returning id into c_luma;

  -- --- Forma: mid-design, one invoice paid, one overdue ---------------
  insert into projects (workspace_id, client_id, name, summary, kind, status, stage_id, area_id, start_date, due_date, fee)
  values (ws, c_forma, 'Forma website', 'Website redesign', 'project', 'active', s_des, a_des,
          current_date - 38, current_date + 10, 7200)
  returning id into p_forma;

  insert into milestones (workspace_id, project_id, stage_id, name, status, due_date, order_index, completed_at)
  values
    (ws, p_forma, s_disc,  'Discovery workshop',  'complete',    current_date - 32, 1, now() - interval '30 days'),
    (ws, p_forma, s_disc,  'Content audit',       'complete',    current_date - 26, 2, now() - interval '25 days'),
    (ws, p_forma, s_des,   'Wireframes',          'complete',    current_date - 12, 3, now() - interval '11 days'),
    (ws, p_forma, s_des,   'Homepage design',     'in_progress', current_date + 2,  4, null),
    (ws, p_forma, s_build, 'Build and test',      'not_started', current_date + 24, 5, null),
    (ws, p_forma, s_hand,  'Handover and training','not_started', current_date + 38, 6, null);

  select id into m_id from milestones where project_id = p_forma and name = 'Homepage design';

  insert into tasks (workspace_id, project_id, milestone_id, title, status, area_id, due_date, estimate_mins, blocked_at, blocked_on, order_index)
  values
    (ws, p_forma, m_id, 'Finalise homepage designs', 'in_progress', a_des, current_date,     120, null, null, 1),
    (ws, p_forma, m_id, 'Second pass on the hero',   'not_started', a_des, current_date + 1,  90, null, null, 2),
    (ws, p_forma, m_id, 'Product photography from Mia', 'blocked',  a_des, current_date - 2,
       null, now() - interval '9 days', 'client', 3),
    -- Deliberately without an estimate: the planner has to show that
    -- it does not know rather than quietly counting it as nothing.
    (ws, p_forma, null, 'Send revised quote for phase 2', 'not_started', a_adm, current_date + 3,
       null, null, null, 4);

  insert into files (workspace_id, project_id, name, description, storage_path, file_type, file_size, uploaded_by)
  values (ws, p_forma, 'Forma_wireframes_v03.pdf', 'Third pass, with the simplified nav.',
          ws || '/' || p_forma || '/forma-wireframes-v03.pdf', 'application/pdf', 2516582, 'owner');
  insert into files (workspace_id, project_id, name, description, link_url, uploaded_by)
  values (ws, p_forma, 'Forma · Design workspace', 'Shared with 2 collaborators',
          'https://www.figma.com/design/example/Forma', 'owner');

  insert into notes (workspace_id, kind, project_id, client_id, title, met_at, decisions, next_steps)
  values (ws, 'meeting', p_forma, c_forma, 'Design check-in', now() - interval '1 day',
          E'Keep the warm palette and simplify the homepage.\nUse a single primary action: "Explore the collection".',
          E'Alex: share revised hero by Wednesday\nMia: send final product photography');

  insert into invoices (workspace_id, client_id, project_id, number, amount, status, issue_date, due_date, paid_date)
  values (ws, c_forma, p_forma, 'HF-0001', 3600, 'paid', current_date - 34, current_date - 20, current_date - 22)
  returning id into inv;
  insert into invoice_line_items (workspace_id, invoice_id, description, quantity, unit_price, line_total)
  values (ws, inv, 'Discovery and wireframes', 1, 3600, 3600);

  insert into invoices (workspace_id, client_id, project_id, number, amount, status, issue_date, due_date, chase_count, last_chased_at)
  values (ws, c_forma, p_forma, 'HF-0002', 2400, 'sent', current_date - 32, current_date - 18, 1, now() - interval '6 days')
  returning id into inv;
  insert into invoice_line_items (workspace_id, invoice_id, description, quantity, unit_price, line_total)
  values (ws, inv, 'Design phase, first half', 1, 2400, 2400);

  -- --- Your own: no client, no fee, and real all the same ------------
  -- The point of the nullable client_id. It has milestones, tasks,
  -- hours and days in the week like anything else; what it does not
  -- have is somebody to invoice.
  --
  -- It does keep a stage. Discovery, design, build and handover really
  -- are about delivering to a client, so 'build' here is a label rather
  -- than a fact — but the project screen is built around those four,
  -- and inventing a fifth state for one demo row would be rebuilding a
  -- screen to make a seed look tidier. The thing worth showing is the
  -- missing client.
  insert into projects (workspace_id, client_id, name, summary, kind, status, stage_id, area_id,
                        start_date, due_date, fee)
  values (ws, null, 'Creative development', 'Three.js, and building something of my own',
          'project', 'active', s_build, a_dev, current_date - 21, current_date + 60, null)
  returning id into p_dev;

  insert into milestones (workspace_id, project_id, stage_id, name, status, due_date, order_index, completed_at)
  values
    (ws, p_dev, s_build, 'Scenes, cameras, renderers',    'complete',    current_date - 7,  1, now() - interval '6 days'),
    (ws, p_dev, s_build, 'Materials and lighting',        'in_progress', current_date + 9,  2, null),
    (ws, p_dev, s_hand,  'Build one thing worth showing', 'not_started', current_date + 52, 3, null);

  select id into m_id from milestones where project_id = p_dev and name = 'Materials and lighting';
  insert into tasks (workspace_id, project_id, milestone_id, title, status, area_id, due_date, estimate_mins, order_index)
  values
    (ws, p_dev, m_id, 'Work through the lighting chapter', 'in_progress', a_dev, current_date + 1, 180, 1),
    (ws, p_dev, m_id, 'Rebuild the scene without the tutorial', 'not_started', a_dev, current_date + 5, 120, 2);


  -- --- Luma: a retainer, in handover, paid up -------------------------
  insert into projects (workspace_id, client_id, name, summary, kind, status, stage_id, area_id, start_date, fee, retainer_hours)
  values (ws, c_luma, 'Luma identity', 'Brand and monthly support', 'retainer', 'active', s_hand, a_des,
          current_date - 120, 900, 8)
  returning id into p_luma;

  insert into milestones (workspace_id, project_id, stage_id, name, status, due_date, order_index, completed_at)
  values
    (ws, p_luma, s_des,  'Identity system',  'complete', current_date - 70, 1, now() - interval '68 days'),
    (ws, p_luma, s_hand, 'Brand guidelines', 'complete', current_date - 20, 2, now() - interval '18 days'),
    (ws, p_luma, s_hand, 'Monthly support',  'in_progress', null,           3, null);

  select id into m_id from milestones where project_id = p_luma and name = 'Monthly support';
  insert into tasks (workspace_id, project_id, milestone_id, title, status, area_id, due_date, estimate_mins, order_index)
  values (ws, p_luma, m_id, 'Send handoff documentation', 'not_started', a_adm, current_date + 3, 60, 1);

  insert into invoices (workspace_id, client_id, project_id, number, amount, status, issue_date, due_date, paid_date)
  values (ws, c_luma, p_luma, 'HF-0003', 900, 'paid', current_date - 12, current_date + 2, current_date - 5);

  -- Next month's, not sent yet, so the money screen has one of each.
  insert into invoices (workspace_id, client_id, project_id, number, amount, status, due_date)
  values (ws, c_luma, p_luma, 'HF-0004', 900, 'draft', current_date + 14);

  -- A goal is a row because work with no client and no deadline never
  -- happens unless an hour is booked against it. The blocks below point
  -- at it, which is what makes the progress bar mean anything.
  insert into goals (workspace_id, title, detail, target_hours, period_start)
  values (ws, 'Build confidence in creative development',
          'Complete 10 hours of the Three.js course.', 10, date_trunc('month', current_date)::date)
  returning id into g_dev;

  -- --- The week: what is blocked out, and what was actually done ------
  insert into time_blocks (workspace_id, project_id, title, kind, starts_at, ends_at)
  values
    (ws, p_forma, 'Deep work',       'client',      (monday + 1) + time '09:00', (monday + 1) + time '11:00'),
    (ws, p_forma, 'Design check-in', 'call',        (monday + 1) + time '11:30', (monday + 1) + time '12:00'),
    (ws, p_luma,  'Retainer catch-up', 'call',       (monday + 1) + time '14:00', (monday + 1) + time '14:30'),
    (ws, p_dev,   'Lighting chapter', 'development', (monday + 2) + time '09:00', (monday + 2) + time '12:30'),
    (ws, p_forma, 'Homepage design', 'client',      (monday + 3) + time '09:30', (monday + 3) + time '13:00'),
    (ws, null,    'Three.js course', 'development', (monday + 3) + time '16:00', (monday + 3) + time '17:00'),
    (ws, p_luma,  'Handover docs',   'client',      (monday + 4) + time '10:00', (monday + 4) + time '12:00');

  update time_blocks set goal_id = g_dev
  where workspace_id = ws and kind = 'development';

  insert into time_entries (workspace_id, project_id, goal_id, minutes, note, entry_date)
  values
    (ws, null, g_dev, 360, 'Three.js: scenes and cameras', monday - 3),
    (ws, p_forma, null, 120, 'Homepage exploration', monday + 1),
    (ws, p_forma, null, 180, 'Hero and nav',       monday + 2),
    (ws, p_dev,   null, 210, 'Lighting and shadows', monday + 2),
    (ws, p_luma,  null, 120, 'Guidelines tidy-up', monday + 1);

  -- --- A thread with two sides to it ----------------------------------
  insert into conversations (workspace_id, client_id, project_id, subject, last_message_at)
  values (ws, c_forma, p_forma, 'Product photography', now() - interval '2 days')
  returning id into conv;

  insert into messages (workspace_id, conversation_id, author, author_name, body, read_by_owner_at, created_at)
  values
    (ws, conv, 'owner', 'You',
     'Morning Mia — the homepage is nearly there. The last thing I need is the product photography; happy to work from anything you have, even phone shots.',
     now() - interval '9 days', now() - interval '9 days'),
    (ws, conv, 'client', 'Mia Chen',
     'Sorry, been flat out. The shoot is Thursday so I should have something by the weekend.',
     now() - interval '7 days', now() - interval '7 days'),
    (ws, conv, 'client', 'Mia Chen',
     'Thursday moved. I will chase the photographer today.',
     null, now() - interval '2 days');

  insert into conversations (workspace_id, client_id, project_id, subject, last_message_at)
  values (ws, c_luma, p_luma, 'This month''s hours', now() - interval '1 day')
  returning id into conv;

  insert into messages (workspace_id, conversation_id, author, author_name, body, read_by_owner_at, created_at)
  values
    (ws, conv, 'client', 'Ada Shah',
     'How many of this month''s hours are left? Hoping to squeeze in the newsletter template.',
     null, now() - interval '1 day');

  -- --- The rest of the business ---------------------------------------
  insert into expenses (workspace_id, description, supplier, category, amount, spent_on, recurring)
  values
    (ws, 'Figma Professional', 'Figma',   'software', 15,  current_date - 1,  'monthly'),
    (ws, 'Supabase Pro',       'Supabase','software', 20,  current_date - 4,  'monthly'),
    (ws, 'Accountant',         'Fenwick', 'services', 180, current_date - 9,  null);


  insert into notes (workspace_id, kind, title, body)
  values
    (ws, 'personal', 'Ideas to come back to',
     E'Try a case study that explains the why, not just the finished screens.\n'
     'Make time for a small creative experiment each Friday.'),
    (ws, 'development', 'Three.js course notes',
     'Scene, camera, renderer. The camera is the thing I keep getting wrong.');

  -- Some dated, some not. An idea with no date is the whole point of a
  -- backlog: it is the thing you write down so a thin week has
  -- something to draw on.
  insert into social_posts (workspace_id, account_id, title, format, status, planned_for, project_id)
  select ws, a.id, p.title, p.format, p.status, p.planned, p.project
  from social_accounts a
  join (values
    ('LinkedIn',  'From wireframe to a thoughtful homepage', 'text',     'scheduled',
       (monday + 1) + time '09:00', p_forma),
    ('LinkedIn',  'Three small accessibility wins',          'carousel', 'draft',
       (monday + 3) + time '10:00', null),
    ('Bluesky',   'Offline-first is mostly about trust',     'text',     'draft',
       (monday + 4) + time '12:00', p_dev),
    ('Instagram', 'Behind the scenes: the Luma guidelines',  'carousel', 'scheduled',
       (monday + 8) + time '11:00', p_luma),
    ('LinkedIn',  'What a discovery workshop actually costs','text',     'idea',
       null, null),
    ('Bluesky',   'The composite foreign key story',         'text',     'idea',
       null, null),
    ('Instagram', 'Workspace, end of year',                  'image',    'idea',
       null, null)
  ) as p(platform, title, format, status, planned, project)
    on lower(a.platform) = lower(p.platform) and a.workspace_id = ws;

  return format(
    'Seeded %s clients, %s projects, %s milestones, %s tasks, %s invoices, %s blocks.',
    (select count(*) from clients    where workspace_id = ws),
    (select count(*) from projects   where workspace_id = ws),
    (select count(*) from milestones where workspace_id = ws),
    (select count(*) from tasks      where workspace_id = ws),
    (select count(*) from invoices   where workspace_id = ws),
    (select count(*) from time_blocks where workspace_id = ws))
    || format(' %s conversations.', (select count(*) from conversations where workspace_id = ws));
end $$;

revoke all on function public.seed_demo(text, boolean) from public, anon, authenticated;
