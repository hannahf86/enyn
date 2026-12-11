# CLAUDE.md — Enyn

Context for anyone, human or model, picking this up.

@AGENTS.md

## What this is

A workspace for one person who designs and builds things for clients.
Not a team tool with the team taken out — the assumptions differ all the
way down. See `docs/features.md` for what is in and, more usefully, what
was deliberately left out.

It is the same shape as Lindon (a vertical SaaS for a solo professional,
with a client-facing half) pointed at web and app work instead of music
teaching. It is **not** a continuation of the JWD client portal; that
codebase was abandoned, and only its lessons came across.

Nothing is live. No real client has ever signed in.

## Stack

Next.js 16 (App Router, **Cache Components on**) · Supabase (Postgres +
Auth, cookie sessions via `@supabase/ssr`) · Tailwind 4 · dnd-kit ·
TypeScript. No `src/` — `app/` is at the root.

## The five things to understand first

**1. The security boundary is the database.** Every row carries a
`workspace_id`, and the policies in `supabase/schema.sql` decide what
comes back. A route that forgets to scope returns nothing rather than
somebody else's rows. The portal this replaces put the boundary in
application code behind a service-role key, and one missing filter was a
silent cross-tenant read.

**There is no service-role client, and adding one is a decision to
defend in review.** `lib/supabase/server.ts` exposes `db()`, which
carries the user's session, and that is the whole data layer.

**2. Login is last; identity is not.** There is no sign-in screen yet.
`proxy.ts` signs you in as `ENYN_DEV_EMAIL` in development, so
`auth.uid()` is a real value and every policy is live while the screens
are built. The shortcut is the login form, never the identity. The
branch cannot run in production.

**3. Next 16 is not the Next.js in your training data.** Middleware is
`proxy.ts`. Cache Components means **reading cookies, `searchParams`,
`params` or the clock outside a `<Suspense>` boundary is a build
error**, not a slow page. Pass promises down to the component behind the
boundary rather than awaiting them in the page body, and call
`await connection()` before reading the clock. Read
`node_modules/next/dist/docs/` before reaching for an API from memory.

**4. The schedule is computed, never arranged.** Nobody drags anything.
`lib/plan.ts` takes the tasks and the working week and decides where
every task goes: a task lands on the day it is due, on a day that does
its kind of work, and moves to the next day that will take it when that
one is full. Five tasks is the most a day takes. The rules are in the
header comment of that file, each one with a reason, and each one has a
test that fails if you change it by accident.

The thing to hold onto: **it is allowed to move work, and never allowed
to do it quietly.** Every task that did not land on its due date carries
`moved`, every one that landed after it carries `late`, and anything the
week cannot hold comes back in `unplaced` for the card to name. A
planner that silently drops the sixth task is how you miss a deadline
while looking at a tidy week.

**5. Almost nothing is written yet.** Settings writes; everything else
reads. Those 7 decorative "+" buttons do nothing on purpose. When that
changes, the rule from the old portal still holds: the form is never the
boundary, and authorship comes from the session, never the request.

## Conventions worth keeping

- **One schema file.** `supabase/schema.sql`, safe to run twice, ending
  in a health view. It replaced forty migration files; do not start a
  migrations folder again until the database has real data in it.
- **Colour and type come from tokens** in `app/globals.css`, never
  literals. The one exception will be the invoice PDF, which prints: a
  token resolves against whoever is looking, so the same invoice would
  come out differently for you and for your client.
- **The mark is a gatehouse**, in `components/brand-mark.tsx` and again
  as `app/icon.svg` for the tab. Two crenellated towers, the wall
  between them and the arch you go through — a drawbridge with the
  bridge left out, because a gate is a thing you are *let through* and
  that is what a client portal is. Same stroke weight as
  `components/icons.tsx` so it sits beside the nav without looking
  imported. It was checked at 220, 72, 40, 24 and 16 pixels; below
  about 20 the merlons close up, so do not use it smaller.

- **Chart colours are computed, not chosen.** Run the palette through
  the validator in the `dataviz` skill. `--series-income` is a deeper
  teal than the UI's because `#0fc3d8` fails the lightness band for a
  mark on this surface.
- **Colour is never the only thing carrying meaning.** Every calendar
  block is labelled with its kind, every chart bar with its value.
- **Times are London, named explicitly** — `lib/dates.ts`, never the
  machine's zone. Vercel runs in UTC and the browser does not.
- **Pure modules where the logic is interesting.** `lib/dates.ts`,
  `lib/cards.ts`, `lib/calendar.ts` have no React and no `next/headers`,
  which is what makes them testable.
- **Commit messages explain the decision**, not the diff — including
  what was deliberately not built. Read a few before writing one.

## Layout

```
app/(workspace)/   every screen, behind one shell
app/globals.css    the tokens; colour lives here and nowhere else
components/        shared UI, all server components unless they need state
lib/*.ts           data loaders and the pure logic they lean on
lib/supabase/      the only client, carrying the session
supabase/          schema.sql, seed.sql
test/              units.mjs (node --test), run.sh (the SQL suite)
proxy.ts           session refresh, and the dev sign-in
```

## Tests

- `npm test` — 25 assertions over the pure modules: card layout, the
  calendar grid, and both 2026 clock changes.
- `./test/run.sh` — applies the schema twice to a throwaway database,
  runs 25 tenancy assertions, seeds three times, prints the health view.
  Run it before merging anything that touches policies or `workspace_id`.
- `npx eslint .` is a real gate and currently clean. `npm run build` is
  a type gate.

## Gotchas

- **A policy that reads its own table recurses**, the read errors, and
  the app reads that as "no membership" — which locks everybody out of
  the product rather than failing visibly. Never reference a table from
  its own policy; put the lookup in a `security definer` function in
  section 2 of the schema.
- **A parent link carries the tenant.** Foreign keys are
  `(workspace_id, parent_id)` against a `unique (workspace_id, id)`,
  never the parent alone — keys are checked outside RLS, so a
  single-column key lets a row carry your workspace and somebody else's
  parent.
- **A composite key that is `on delete set null` must name its column**
  — `set null (project_id)`. Without the list Postgres nulls every
  column in the key, `workspace_id` included, and that column is NOT
  NULL: deleting a project with an invoice on it fails with an error
  naming the wrong problem.
- **`clients.workspace_id` takes its default from an ALTER** at the end
  of section 2, because the table is declared before
  `auth_workspace_id()` exists. `memberships` deliberately has no
  default: granting access should not be the one write nobody thinks
  about.
- **Turbopack caches the theme.** A new token in `globals.css` does not
  produce its utility until `.next` is cleared. It looks exactly like
  broken CSS.
- **Node's type stripping will not resolve `./dates` to `./dates.ts`.**
  `test/ts-hook.mjs` does that for the test runner so the application's
  imports can stay normal.
- **`lib/demo.ts` is scaffolding.** Three invented clients, shown when
  no Supabase credentials exist, so the screens can be reviewed before
  the database is stood up. It mirrors `supabase/seed.sql`, which is the
  real version. Delete it once there is a database worth seeding.
- **Adding a dashboard card** means adding it to `CARDS` in
  `lib/cards.ts` and to the `cards` map in `today/dashboard.tsx`.
  `parseLayout` then appends it for anyone whose saved order predates
  it — without that, every new card is invisible to everyone who has
  ever dragged one.
- **Inbox has no tables behind it.** Neither does Settings. The nav
  points at them and the pages say so.
- **The typeface is unsettled.** The designs render in Maven Pro, which
  is Jorvik's brand face rather than Enyn's. It is one variable in
  `app/layout.tsx`.

## Standing up a database

1. A Supabase project, London region.
2. Run `supabase/schema.sql` in the SQL editor.
3. Create yourself a user under Authentication → Users. A trigger gives
   every new account a workspace, named from the address — so this step
   is enough to sign in.
4. To name it something better:
   `select public.bootstrap_workspace('Your Studio','you','you@example.com','HF');`
   It renames the one the trigger made rather than adding a second.
5. For the three demo clients: run `supabase/seed.sql` — which defines
   the function and nothing else — and then call it:
   `select public.seed_demo('you@example.com');`
6. Fill in `.env.local` from `.env.example`, including `ENYN_DEV_EMAIL`
   and `ENYN_DEV_PASSWORD`.
7. `select * from public.enyn_health;` — six rows, all `ok`.
