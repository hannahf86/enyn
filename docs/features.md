# Enyn — what we're building

A workspace for one person who designs and builds things for clients.
Not a team tool with the team taken out: the assumptions are different all
the way down. One person's day, one person's money, one person's clients.

Enyn is the same shape as Lindon — a vertical SaaS for a solo professional,
with a client-facing half — pointed at web and app work instead of music
teaching.

In one sentence: **Enyn runs the business side of a one-person studio —
the work, the money and the client relationship — and plans the
marketing.** Project management is one of four things it does rather
than the frame around the others, and the money half is the one a
general-purpose board cannot do. That is the part people pay for.

## Who it's for

A freelance designer or developer working alone. They have three to eight
live clients, bill in project fees or retainers, lose money to unchased
invoices and lose days to work that was waiting on a client reply nobody
noticed had gone quiet.

## Where it is now

Everything in *The screens* below is built and runs against a real
Supabase database: nine screens, both themes, sign-in, and a workspace
provisioned for every new account. Three paths write — the dashboard
card order, the settings forms and an inbox reply. Everything else
reads.

`lib/demo.ts` still stands in when no database is configured, so a
fresh clone shows three invented clients rather than an empty shell.
It goes when there is no longer a reason to run without a database.

## Not built, in the order it matters

1. **The client portal.** The half that makes the rest worth having.
   Messaging, files and approvals are currently a filing cabinet only
   the freelancer opens. The schema carries clients, memberships and
   per-side read state from the first migration, so this is an
   addition rather than a rewrite — but no screens exist.
2. **Real file storage.** See *Documents and files*. Today the app
   records that a file exists; it cannot hold one.
3. **Email that arrives.** Supabase's built-in SMTP is rate-limited to
   a few messages an hour, which is how a client invite silently went
   missing on the portal this replaces. Resend, before anyone else
   signs up.
4. **Stripe, plans and limits.** Clients are unlimited until there is
   pricing to limit them with.

## Cut deliberately

- **Seats and collaborators.** The sidebar says solo workspace and
  means it. Multi-user doubles the difficulty of every table.
- **Social publishing and analytics.** Enyn plans posts; it does not
  post them. Follower counts and impressions are behind APIs that are
  partner-gated (LinkedIn) or need a business account and a Facebook
  page (Instagram), and a stat panel right for one network in three is
  worse than none.

## The screens

### Today
The answer to "what do I do now".

- The working week, filled in for you. A task lands on the day it is
  due, on a day that does its kind of work — **areas** (design,
  development, admin) are assigned to days in settings, so a design task
  heads for a design day. A full day sends the next task on to the next
  one that will take it, and the task says it has moved. Five a day,
  and anything the week cannot hold is named rather than dropped.
- Each day against its own length: your hours, minus your breaks, minus
  what the calendar already has. Over is its own colour and its own
  words.
- Active projects with hours done against hours planned.
- What's **blocked** — waiting on a client, and for how long. The most
  common state in freelance work and the one nothing else shows.
- What you're **owed** — overdue invoices, with the age of the debt.
- Cards are draggable and the arrangement is remembered. Filtering later.

### Projects
- Four stages across the top: discovery, design, build, handover. Fixed in
  the UI, stored as rows so they can be renamed without a migration.
- Milestones sit inside a stage. Tasks sit inside a milestone. Both are
  yours to name — the stages are the only fixed thing.
- Tabs: overview, tasks, time & schedule, files & links.
- Files and links, with a note on each saying what it is — see
  *Documents and files* for what that does and does not mean yet.
- Meeting notes with a decisions log and next steps.
- The client's contact details, their timezone, their working hours.

### Calendar
- Work blocks and calls in one view, day / week / month.
- Blocks carry a kind — client work, development, a call — and the colour
  follows the kind, never only the colour.
- Times are London, named explicitly, never the machine's zone.
- Feed out as ICS so it appears in whatever calendar they already use.

### Documents and files

The thinnest part of the product, and the one most often assumed to be
finished. What exists today:

- A `project_files` row records a name, a description, who it came
  from, and either a storage path **or** a link. A CHECK constraint
  insists on one of the two, so there is no such thing as a file row
  pointing at nothing.
- The Files tab lists them. A Figma or Drive link is genuinely useful
  already: most of what gets shared on this kind of work lives
  somewhere else anyway.

**Two homes, one table.** A file either belongs to a project or
belongs to the studio — a signed contract, an insurance certificate,
your terms. Both are a name, a note and somewhere it lives, so both
are rows in `files` with `project_id` null for the studio's own. Two
tables would have meant two upload paths, two sets of policies, and a
union the first time anyone asked for everything belonging to a
client.

That also makes the studio's shelf private by construction rather than
by remembering: the client read policy matches on "project_id is one
of yours", and null is never one of yours.

A file can say when it **stops being true** — `expires_on`. An
insurance certificate, a domain, a DBS check. Telling you before
something lapses is the one thing a filing cabinet should do for you.

What does not exist yet: the upload itself. `supabase/storage.sql`
defines the buckets and their policies, and `lib/storage.ts` builds the
paths, but nothing in the app puts a file in a bucket and "Download ↓"
is still text rather than a link.

What is left, in this order:

1. Run `supabase/storage.sql` — two buckets, `files` private and
   `logos` public, with policies matching on the first path segment.
2. Upload from the project page and from the studio shelf, writing the
   `files` row **in the same action**, so a file cannot land in the
   bucket without being recorded. The portal this replaces had exactly
   that bug: the upload succeeded, the row failed, and the file
   vanished from the app while still costing storage.
3. Signed URLs for download, short-lived, per request.
4. A Documents screen for the studio shelf, with what is expiring on
   it, and the same list surfaced on Today when something is close.
5. Client upload, with the portal — insert only. A file that has been
   sent stays sent.

One exception to the private bucket: a logo goes on invoices and into
emails, read by people who are not signed in, and a signed URL in an
email is a broken image with a stopwatch on it. Logos go in a public
bucket, writes still scoped by the first path segment. Nothing else is
public.

### Inbox
- Threads with a client, usually about one of their projects.
- Messages record **which side** spoke rather than which user id, so a
  client whose account is revoked later does not take their half of
  the conversation with them.
- Read state is per side: "unread" means something different to each of
  them, and one column would have to lie to one of them.
- Replies are written as the owner by the server, never from the form.

### Clients
- Contact details, their projects, their invoices, their files.
- Unlimited. Archived rather than deleted: "what did I do for them in June"
  stays answerable after they stop being a client.

### Notes
Three kinds, kept apart on purpose:

- **Personal** — private, unattached, a place to think.
- **Professional development** — what you're learning, hours against a
  goal. Work with no client and no deadline never happens unless it has an
  hour against it.
- **Meeting notes** — attached to a project or a client, with decisions and
  next steps.

### Social media plan
Planning, not analytics.

- A tab per platform; a calendar of what's going out and when.
- Drafts and scheduled items, so gaps in the week are visible.
- Nothing publishes automatically. A scheduled post is a reminder.

### Finances
- Quotes, then invoices: one-off, per milestone, or a monthly retainer.
- Chasing. An invoice that is late says so, and can nudge.
- Expenses with receipts.
- Tax set aside — a running figure of what not to spend.
- Year-end export.
- Branded PDFs: their logo, their colour, their details.

## How it's built

### Tenancy
Every row carries a workspace id, not null, defaulted from the signed-in
identity, and the boundary lives in Postgres rather than in application
code. A route that forgets to scope returns nothing, rather than returning
somebody else's rows.

This is the one decision carried over from the portal this replaces, where
the boundary was in code, every query used the service-role key, and a
single forgotten filter was a leak with nothing underneath it. Retrofitting
cost weeks. Doing it first costs a day.

### Identity before login
Locally the app opens as a seeded user in a seeded workspace. No login
screen, no faff. The queries still carry that identity, so the policies are
live the whole time and the login screen, when it arrives, only changes
where the id comes from.

### Time
Two different facts, two tables:

- **Blocks** — time you set aside. Planned.
- **Entries** — time you spent. Logged.

"12 of 18 hours" only means something if both exist, and billing by time
later needs the second.

### Parent links carry the tenant
Where a row points at another row, the key is (parent, workspace) against a
unique (id, workspace), not (parent) alone. Foreign keys are checked outside
row-level security, so a single-column key lets a row carry your workspace
id and somebody else's parent.

### Drag and drop
A library, not raw browser drag events, so cards can be moved by keyboard
as well as mouse.

## Still open

- Whether retainers invoice automatically or just remind.
- What a client sees first when the portal arrives, and whether the
  workspace's theme should beat their device's preference there. It
  does not today: their choice wins, then their system, then dark.
- Whether a meeting note's "next steps" should be real tasks rather
  than lines of text. They would then appear in *work due this week*,
  which is where they belong, at the cost of coupling two tables.
- Where documents that belong to no project live — a contract with a
  client, an insurance certificate. Today there is nowhere to put one.
