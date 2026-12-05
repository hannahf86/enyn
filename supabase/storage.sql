-- ============================================================
-- ENYN — STORAGE
-- ============================================================
-- Separate from schema.sql for one reason: storage.objects is owned by
-- supabase_storage_admin, and on a current Supabase project a migration
-- run as the database owner cannot create policies on it. These have to
-- go in through the SQL editor, which runs with enough privilege.
--
-- Run this once, after schema.sql. If it errors with "must be owner of
-- table objects", you are running it somewhere other than the SQL
-- editor.
--
-- Two buckets, and the difference matters.

-- --- Private: everything anyone shares -------------------------------
insert into storage.buckets (id, name, public)
values ('files', 'files', false)
on conflict (id) do nothing;

-- --- Public, deliberately: logos -------------------------------------
-- A logo goes on an invoice and into an email, read by people who are
-- not signed in, and a signed URL in an email is a broken image with a
-- stopwatch on it. Reads are open; writes are still scoped to the
-- workspace in the first path segment. Nothing else is public.
insert into storage.buckets (id, name, public)
values ('logos', 'logos', true)
on conflict (id) do nothing;

-- --- Who may touch what ----------------------------------------------
-- The tenancy is in the path. Every object in `files` is
--   {workspaceId}/{projectId}/{name}   for a project's files
--   {workspaceId}/studio/{name}        for the studio's own
-- so the first segment is the question "is this yours", and these
-- policies ask it the same way every table does.

drop policy if exists files_owner on storage.objects;
create policy files_owner on storage.objects for all
  to authenticated
  using (
    bucket_id = 'files'
    and (storage.foldername(name))[1] in (
      select w.id::text from workspaces w
      where w.id in (select public.auth_workspace_ids())
    )
  )
  with check (
    bucket_id = 'files'
    and (storage.foldername(name))[1] in (
      select w.id::text from workspaces w
      where w.id in (select public.auth_workspace_ids())
    )
  );

-- A client may read files in their own projects, and may add one. No
-- update, no delete: a file that has been sent stays sent, and "I
-- definitely sent that" is a conversation worth having with the
-- evidence still there.
drop policy if exists files_client_read on storage.objects;
create policy files_client_read on storage.objects for select
  to authenticated
  using (
    bucket_id = 'files'
    and (storage.foldername(name))[2] in (
      select p.id::text from projects p
      where p.id in (select public.auth_client_project_ids())
    )
  );

drop policy if exists files_client_write on storage.objects;
create policy files_client_write on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'files'
    and (storage.foldername(name))[2] in (
      select p.id::text from projects p
      where p.id in (select public.auth_client_project_ids())
    )
  );

-- Logos: anyone may look, only the workspace may write.
drop policy if exists logos_read on storage.objects;
create policy logos_read on storage.objects for select
  using (bucket_id = 'logos');

drop policy if exists logos_write on storage.objects;
create policy logos_write on storage.objects for all
  to authenticated
  using (
    bucket_id = 'logos'
    and (storage.foldername(name))[1] in (
      select w.id::text from workspaces w
      where w.id in (select public.auth_workspace_ids())
    )
  )
  with check (
    bucket_id = 'logos'
    and (storage.foldername(name))[1] in (
      select w.id::text from workspaces w
      where w.id in (select public.auth_workspace_ids())
    )
  );

select
  (select count(*) from storage.buckets where id in ('files', 'logos')) as buckets,
  (select count(*) from pg_policies
    where schemaname = 'storage'
      and policyname in ('files_owner', 'files_client_read',
                         'files_client_write', 'logos_read', 'logos_write')) as policies;
