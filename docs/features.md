# Enyn — what we're building

A workspace for one person who designs and builds things for clients.
Not a team tool with the team taken out: the assumptions are different all
the way down. One person's day, one person's money, one person's clients.

Enyn is the same shape as Lindon — a vertical SaaS for a solo professional,
with a client-facing half — pointed at web and app work instead of music
teaching.

## Who it's for

A freelance designer or developer working alone. They have three to eight
live clients, bill in project fees or retainers, lose money to unchased
invoices and lose days to work that was waiting on a client reply nobody
noticed had gone quiet.

## In v1

The freelancer's own workspace. Everything below renders real data from a
real database, scoped to a workspace, with no login screen in the way.

## Not in v1, and why

- **Login, signup, Stripe.** Deliberately last. The dashboard is the thing
  worth testing, and authentication is the thing most likely to make
  testing it annoying. Identity is still in the schema from the first day
  (see *Tenancy* below) so adding the login screen changes where the user
  id comes from and nothing else.
- **The client portal.** It needs client logins, which are last. The schema
  carries clients as first-class rows from the start, so the portal is an
  addition rather than a rewrite.
- **Seats and collaborators.** Cut. The sidebar says solo workspace and
  means it. Clients are unlimited for now; limits arrive with pricing.
- **Social publishing.** Enyn plans posts. It does not post them. Follower
  counts, impressions and engagement are out entirely — the numbers worth
  having are behind APIs that are either partner-gated (LinkedIn) or need a
  business account and a Facebook page (Instagram), and a stat panel that
  works for one network out of three is worse than no stat panel.

## The screens

### Today
The answer to "what do I do now".

- What's due this week, as a short list you can tick off.
- Today's schedule: work blocks and calls, with the gap between them.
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
- Tabs: overview, tasks, time & schedule, files & links, messages.
- Files both ways, with a note on each saying what it is.
- Meeting notes with a decisions log and next steps.
- The client's contact details, their timezone, their working hours.

### Calendar
- Work blocks and calls in one view, day / week / month.
- Blocks carry a kind — client work, development, a call — and the colour
  follows the kind, never only the colour.
- Times are London, named explicitly, never the machine's zone.
- Feed out as ICS so it appears in whatever calendar they already use.

### Inbox
- Messages with clients, threaded per project.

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
- What a client sees first when the portal arrives.
