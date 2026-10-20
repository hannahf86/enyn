# Supabase

Database schema for Enyn. The app talks to Supabase with row-level security on,
so every table is scoped to the signed-in studio owner (`user_id = auth.uid()`).

## Files

- `migrations/20261020120000_init.sql` — tables, enums, RLS policies, the
  `updated_at` triggers, and the new-user → `profiles` trigger.
- `seed.sql` — demo content for `demo@enyn.test` (matches the dashboard).

## Applying it

### Option A — SQL editor (quickest, no tooling)

1. Open the project in the Supabase dashboard → **SQL Editor**.
2. Paste the contents of `migrations/20261020120000_init.sql`, run it.
3. (Optional) Paste `seed.sql`, run it, to populate the demo account.

### Option B — Supabase CLI

```bash
npx supabase link --project-ref cypmmpcqanznbghdzgez
npx supabase db push          # applies migrations/
npx supabase db execute --file supabase/seed.sql   # optional demo data
```

## Regenerating types

`lib/supabase/database.types.ts` is hand-written to match the migration. After
schema changes, regenerate it once the CLI is linked:

```bash
npx supabase gen types typescript --linked > lib/supabase/database.types.ts
```

## Notes

- Money is stored as integer **pence** (`amount_pence`); time as integer
  **minutes**. Format at the edge.
- The service-role key bypasses RLS — only use `lib/supabase/admin.ts` in
  server-only code.
