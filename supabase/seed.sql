-- Enyn demo seed
-- Populates the demo account (demo@enyn.test) with the same content the Studio
-- overview shows, so the dashboard looks real once the widgets read from the
-- database. Safe to run once; it no-ops if that user already has clients.
--
-- Money is in pence, time in minutes.

do $$
declare
  v_uid uuid;
begin
  select id into v_uid from auth.users where email = 'demo@enyn.test';

  if v_uid is null then
    raise notice 'Seed skipped: demo@enyn.test not found.';
    return;
  end if;

  if exists (select 1 from clients where user_id = v_uid) then
    raise notice 'Seed skipped: demo account already has data.';
    return;
  end if;

  -- Clients
  insert into clients (user_id, name, contact_name) values
    (v_uid, 'Northline Studio', 'Priya Shah'),
    (v_uid, 'You Will Be CIC', 'Marcus Reed'),
    (v_uid, 'Dr Sarah Feehan', 'Sarah Feehan'),
    (v_uid, 'York Cycle Works', 'Tom Allerton'),
    (v_uid, 'Field & Form', 'Grace Okoro');

  -- Projects (the build pipeline). Mark three as live retainers.
  insert into projects (user_id, client_id, name, kind, phase, progress, is_live, retainer_minutes) values
    (v_uid, (select id from clients where user_id = v_uid and name = 'Dr Sarah Feehan'), 'Resources build',    'Resources build',   'development', 65, true,  0),
    (v_uid, (select id from clients where user_id = v_uid and name = 'You Will Be CIC'), 'Site build',         'Site build',        'design',      40, true,  480),
    (v_uid, (select id from clients where user_id = v_uid and name = 'York Cycle Works'), 'Website build',     'Website build',     'testing',     80, false, 0),
    (v_uid, (select id from clients where user_id = v_uid and name = 'Field & Form'), 'Portfolio website',     'Portfolio website', 'development', 55, true,  300),
    (v_uid, (select id from clients where user_id = v_uid and name = 'Northline Studio'), 'Brand & website',   'Brand & website',   'discovery',   15, false, 0);

  -- Tasks due this week
  insert into tasks (user_id, project_id, client_id, title, status, due_date) values
    (v_uid, (select id from projects where user_id = v_uid and name = 'Brand & website'),   (select id from clients where user_id = v_uid and name = 'Northline Studio'), 'Confirm conversion flow',    'todo', date '2026-10-30'),
    (v_uid, (select id from projects where user_id = v_uid and name = 'Site build'),        (select id from clients where user_id = v_uid and name = 'You Will Be CIC'),  'Review homepage copy',       'todo', date '2026-10-16'),
    (v_uid, (select id from projects where user_id = v_uid and name = 'Resources build'),   (select id from clients where user_id = v_uid and name = 'Dr Sarah Feehan'),  'Connect enquiry form',       'todo', date '2026-10-16'),
    (v_uid, (select id from projects where user_id = v_uid and name = 'Website build'),     (select id from clients where user_id = v_uid and name = 'York Cycle Works'), 'Finish accessibility checks','todo', date '2026-10-19'),
    (v_uid, (select id from projects where user_id = v_uid and name = 'Resources build'),   (select id from clients where user_id = v_uid and name = 'Dr Sarah Feehan'),  'Resources template',         'todo', current_date),
    (v_uid, (select id from projects where user_id = v_uid and name = 'Portfolio website'), (select id from clients where user_id = v_uid and name = 'Field & Form'),     'Finalise design tokens',     'todo', date '2026-10-25');

  -- Invoices
  insert into invoices (user_id, client_id, amount_pence, status, issued_at) values
    (v_uid, (select id from clients where user_id = v_uid and name = 'Northline Studio'), 180000, 'overdue',         date '2026-09-20'),
    (v_uid, (select id from clients where user_id = v_uid and name = 'Dr Sarah Feehan'),  108000, 'due',             date '2026-10-05'),
    (v_uid, (select id from clients where user_id = v_uid and name = 'You Will Be CIC'),   60000, 'confirm_payment', date '2026-10-10'),
    (v_uid, (select id from clients where user_id = v_uid and name = 'Field & Form'),      72000, 'issued',          date '2026-10-12'),
    (v_uid, (select id from clients where user_id = v_uid and name = 'York Cycle Works'),  48000, 'issued',          date '2026-10-12');

  -- Time entries against the retainers (You Will Be CIC 6h/8h, Field & Form 2h/5h)
  insert into time_entries (user_id, project_id, minutes, note) values
    (v_uid, (select id from projects where user_id = v_uid and name = 'Site build'),        360, 'October retainer'),
    (v_uid, (select id from projects where user_id = v_uid and name = 'Portfolio website'), 120, 'October retainer');

  -- Approvals waiting on the studio owner
  insert into approvals (user_id, project_id, client_id, title, state) values
    (v_uid, (select id from projects where user_id = v_uid and name = 'Site build'),        (select id from clients where user_id = v_uid and name = 'You Will Be CIC'), 'Homepage direction', 'waiting'),
    (v_uid, (select id from projects where user_id = v_uid and name = 'Resources build'),   (select id from clients where user_id = v_uid and name = 'Dr Sarah Feehan'), 'Resources layout',   'waiting'),
    (v_uid, (select id from projects where user_id = v_uid and name = 'Portfolio website'), (select id from clients where user_id = v_uid and name = 'Field & Form'),    'Can we use these images commercially?', 'queued');

  -- Today's agenda (Make space for good work)
  insert into events (user_id, project_id, client_id, title, starts_at, duration_min, confirmed) values
    (v_uid, (select id from projects where user_id = v_uid and name = 'Resources build'), (select id from clients where user_id = v_uid and name = 'Dr Sarah Feehan'), 'Resources template', current_date + time '09:30', 60, false),
    (v_uid, (select id from projects where user_id = v_uid and name = 'Site build'),      (select id from clients where user_id = v_uid and name = 'You Will Be CIC'),  'Design review call', current_date + time '13:00', 45, true),
    (v_uid, null, null, 'Invoice follow-up', current_date + time '16:00', 15, false);

  -- Latest client note
  insert into client_notes (user_id, client_id, project_id, title, body) values
    (v_uid,
     (select id from clients where user_id = v_uid and name = 'Dr Sarah Feehan'),
     (select id from projects where user_id = v_uid and name = 'Resources build'),
     'Resources copy.docx',
     'Final copy attached. Please use the updated external link on page two.');

  raise notice 'Seed complete for demo@enyn.test.';
end $$;
