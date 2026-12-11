import type { Block } from "./calendar";
import type { Client } from "./clients";
import type { Finances } from "./finances";
import type { Notebook } from "./notes";
import type { Plan } from "./social";
import type { Thread } from "./inbox";
import { OWN_WORK, type Project } from "./projects";
import type { Dashboard, Day } from "./dashboard";
import { planWeek } from "./plan";

/**
 * Three clients, so there is something to look at.
 *
 * This exists only while there is no database. Every entry point checks
 * for Supabase credentials first and this is what it falls back to, so
 * the moment .env.local points at a real project these rows stop being
 * reachable. It mirrors supabase/seed.sql, which is the real version of
 * the same three clients — that one you can edit, break and re-run.
 *
 * Deliberately not random: a fixture that changes every reload cannot be
 * compared against yesterday's screenshot.
 */
const day = 86_400_000;
const at = (offset: number, hhmm = "09:00") => {
  const d = new Date(Date.now() + offset * day);
  const [h, m] = hhmm.split(":").map(Number);
  d.setUTCHours(h, m, 0, 0);
  return d.toISOString();
};
const date = (offset: number) => at(offset).slice(0, 10);

export function demoProjects(): Project[] {
  return [
    {
      id: "demo-forma",
      name: "Forma website",
      summary: "Website redesign",
      kind: "project",
      status: "active",
      stage: "design",
      due: date(10),
      fee: 7200,
      retainerHours: null,
      client: {
        id: "demo-c-forma", name: "Forma", company: "Forma Studio Ltd", contact: "Mia Chen",
        email: "mia@forma.studio", timeZone: "Europe/London", hours: "09:00–17:00",
      },
      milestones: [
        { id: "m1", name: "Discovery workshop", status: "complete", due: date(-32), stage: "discovery" },
        { id: "m2", name: "Content audit", status: "complete", due: date(-26), stage: "discovery" },
        { id: "m3", name: "Wireframes", status: "complete", due: date(-12), stage: "design" },
        { id: "m4", name: "Homepage design", status: "in_progress", due: date(2), stage: "design" },
        { id: "m5", name: "Build and test", status: "not_started", due: date(24), stage: "build" },
        { id: "m6", name: "Handover and training", status: "not_started", due: date(38), stage: "handover" },
      ],
      tasks: [
        { id: "t1", title: "Finalise homepage designs", status: "in_progress", due: date(0), milestone: "Homepage design", blockedAt: null, blockedOn: null },
        { id: "t2", title: "Second pass on the hero", status: "not_started", due: date(1), milestone: "Homepage design", blockedAt: null, blockedOn: null },
        { id: "t3", title: "Product photography from Mia", status: "blocked", due: date(-2), milestone: "Homepage design", blockedAt: at(-9), blockedOn: "client" },
        { id: "t4", title: "Send revised quote for phase 2", status: "not_started", due: date(3), milestone: null, blockedAt: null, blockedOn: null },
      ],
      files: [
        { id: "f1", name: "Forma_wireframes_v03.pdf", description: "Third pass, with the simplified nav.", link: null, kind: "application/pdf", size: 2_516_582 },
        { id: "f2", name: "Forma · Design workspace", description: "Shared with 2 collaborators", link: "https://www.figma.com/design/example/Forma", kind: "link", size: null },
      ],
      notes: [
        {
          id: "n1", title: "Design check-in", metAt: at(-1, "11:30"),
          decisions: "Keep the warm palette and simplify the homepage.\nUse a single primary action: “Explore the collection”.",
          nextSteps: "Alex: share revised hero by Wednesday\nMia: send final product photography",
        },
      ],
      time: {
        weekPlanned: 330, weekLogged: 300, totalLogged: 1860, totalBillable: 1740,
        blocks: [
          { id: "fb1", title: "Deep work", kind: "client", from: at(0, "09:00"), to: at(0, "11:00") },
          { id: "fb2", title: "Design check-in", kind: "call", from: at(0, "11:30"), to: at(0, "12:00") },
          { id: "fb3", title: "Homepage design", kind: "client", from: at(2, "09:30"), to: at(2, "13:00") },
        ],
        entries: [
          { id: "fe1", date: date(0), minutes: 120, note: "Homepage exploration", billable: true },
          { id: "fe2", date: date(-1), minutes: 180, note: "Hero and nav", billable: true },
          { id: "fe3", date: date(-4), minutes: 120, note: "Rework after feedback", billable: false },
          { id: "fe4", date: date(-7), minutes: 240, note: "Wireframe revisions", billable: true },
        ],
      },
      money: { invoiced: 6000, paid: 3600, overdue: 2400 },
    },
    {
      id: "demo-dev",
      name: "Creative development",
      summary: "Three.js, and building something of my own",
      kind: "project",
      status: "active",
      stage: "build",
      due: date(60),
      fee: null,
      retainerHours: null,
      // No client, which is the whole point of this one: your own work
      // is a project in every way except having somebody to invoice.
      client: {
        id: "", name: OWN_WORK, company: null, contact: null,
        email: null, timeZone: null, hours: null,
      },
      milestones: [
        { id: "m7", name: "Scenes, cameras, renderers", status: "complete", due: date(-7), stage: "build" },
        { id: "m8", name: "Materials and lighting", status: "in_progress", due: date(9), stage: "build" },
        { id: "m9", name: "Build one thing worth showing", status: "not_started", due: date(52), stage: "handover" },
      ],
      tasks: [
        { id: "t5", title: "Work through the lighting chapter", status: "in_progress", due: date(1), milestone: "Materials and lighting", blockedAt: null, blockedOn: null },
        { id: "t6", title: "Rebuild the scene without the tutorial", status: "not_started", due: date(5), milestone: "Materials and lighting", blockedAt: null, blockedOn: null },
      ],
      files: [],
      notes: [],
      time: {
        weekPlanned: 240, weekLogged: 210, totalLogged: 3120, totalBillable: 3120,
        blocks: [
          { id: "ob1", title: "Discovery call", kind: "call", from: at(0, "14:00"), to: at(0, "14:30") },
          { id: "ob2", title: "Offline sync", kind: "client", from: at(1, "09:00"), to: at(1, "12:30") },
        ],
        entries: [
          { id: "oe1", date: date(-1), minutes: 210, note: "Sync queue", billable: true },
          { id: "oe2", date: date(-3), minutes: 300, note: "Auth flow", billable: true },
        ],
      },
      money: { invoiced: 0, paid: 0, overdue: 0 },
    },
    {
      id: "demo-luma",
      name: "Luma identity",
      summary: "Brand and monthly support",
      kind: "retainer",
      status: "active",
      stage: "handover",
      due: null,
      fee: 900,
      retainerHours: 8,
      client: {
        id: "demo-c-luma", name: "Luma Studio", company: "Luma", contact: "Ada Shah",
        email: "hello@luma.studio", timeZone: "Europe/London", hours: "10:00–16:00",
      },
      milestones: [
        { id: "m12", name: "Identity system", status: "complete", due: date(-70), stage: "design" },
        { id: "m13", name: "Brand guidelines", status: "complete", due: date(-20), stage: "handover" },
        { id: "m14", name: "Monthly support", status: "in_progress", due: null, stage: "handover" },
      ],
      tasks: [
        { id: "t7", title: "Send handoff documentation", status: "not_started", due: date(3), milestone: "Monthly support", blockedAt: null, blockedOn: null },
      ],
      files: [],
      notes: [],
      time: {
        weekPlanned: 120, weekLogged: 120, totalLogged: 960, totalBillable: 900,
        blocks: [
          { id: "lb1", title: "Handover docs", kind: "client", from: at(3, "10:00"), to: at(3, "12:00") },
        ],
        entries: [
          { id: "le1", date: date(-2), minutes: 120, note: "Guidelines tidy-up", billable: true },
        ],
      },
      money: { invoiced: 900, paid: 900, overdue: 0 },
    },
  ];
}

/** One day of the demo week, run through the real planner. */
/**
 * The demo week, planned by the real planner.
 *
 * It would be easier to write out which task sits on which day. It
 * would also be a lie: the signed-out dashboard would show placements
 * the app does not actually make. So the demo gives the planner the
 * same things the database gives it — days with an area and an estimate
 * on every task — and lets it decide.
 *
 * Which means the demo is also a test you can see. Wednesday is over
 * because two development tasks are due on it; the second one lands on
 * Thursday and says it is late; the sync spec does not fit the week at
 * all and is named at the bottom of the card rather than dropped.
 */
const DEMO_AREAS: [string, string][] = [
  ["design", "Design"], ["design", "Design"],
  ["development", "Development"], ["development", "Development"],
  ["admin", "Admin"],
];

/** Minutes of calls and deep work already in the calendar, Mon–Fri. */
const DEMO_BLOCKED = [150, 30, 270, 60, 0];

/** title, project, estimate, area, due (0 = Monday), booked on */
const DEMO_TASKS: [string, string | null, number | null, string, number, number?][] = [
  ["Finalise homepage designs", "Forma website", 120, "design", 0, 0],
  ["Second pass on the hero", "Forma website", 90, "design", 0],
  ["Hero animation pass", "Forma website", 120, "design", 0],
  ["Illustration set", "Forma website", 180, "design", 1],
  ["Brand guidelines tidy-up", "Luma identity", 90, "design", 1],
  ["Work through the lighting chapter", "Creative development", 180, "development", 2],
  ["Rebuild the scene without the tutorial", "Creative development", 120, "development", 2],
  ["Materials and shadows", "Creative development", 150, "development", 3],
  ["Read the chapter on loaders", "Creative development", 60, "development", 4],
  ["Send handoff documentation", "Luma identity", 60, "admin", 2],
  ["Invoice for milestone two", null, 20, "admin", 3],
  ["Send revised quote for phase 2", null, null, "admin", 4],
];

function demoWeek(dayOf: (i: number) => string) {
  const plan = planWeek({
    days: DEMO_AREAS.map(([areaKey, areaName], i) => ({
      date: dayOf(i),
      areaKey,
      areaName,
      // Seven hours with an hour of breaks, which is what a new
      // workspace gets.
      workMins: 420,
      breakMins: 60,
      blockedMins: DEMO_BLOCKED[i],
    })),
    tasks: DEMO_TASKS.map(([title, project, estimateMins, areaKey, due, bookedOn], i) => ({
      id: `w${i + 1}`,
      title,
      project,
      estimateMins,
      areaKey,
      dueDate: dayOf(due),
      bookedOn: bookedOn === undefined ? null : dayOf(bookedOn),
      orderIndex: i,
    })),
  });

  return {
    week: plan.days.map((d, i): Day => ({ ...d, weekday: i + 1, focus: d.areaName })),
    unplaced: plan.unplaced,
  };
}

/** Who the demo pretends you are. */
export const DEMO_NAME = "Hannah";

/** The same three clients, seen from the dashboard. */
export function demoDashboard(now: Date): Dashboard {
  const monday = new Date(now);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const dayOf = (i: number) =>
    new Date(monday.getTime() + i * day).toISOString().slice(0, 10);

  return {
    viewer: null,
    greeting: DEMO_NAME,
    now,
    ...demoWeek(dayOf),
    projects: [
      { id: "demo-forma", client: "Forma", name: "Website redesign", stage: "Design",
        waitingOn: [{ id: "t3", title: "Product photography from Mia", days: 9 }] },
      { id: "demo-dev", client: OWN_WORK, name: "Three.js, and building something of my own", stage: "Build",
        waitingOn: [] },
      { id: "demo-luma", client: "Luma Studio", name: "Brand and monthly support",
        stage: "Handover", waitingOn: [] },
    ],
    money: {
      incoming: [
        { id: "i2", client: "Forma", description: "Design phase, first half",
          amount: 2400, due: dayOf(-11), late: 18 },
        { id: "i4", client: "Luma Studio", description: "Retainer, next month",
          amount: 4000, due: dayOf(13), late: 0 },
      ],
      outgoings: [
        { id: "e1", description: "Figma Professional", amount: 15, recurring: "monthly" },
        { id: "e2", description: "Supabase Pro", amount: 20, recurring: "monthly" },
        { id: "e3", description: "Accountant", amount: 180, recurring: null },
      ],
      inTotal: 6400,
      outTotal: 215,
    },
    posts: [
      { id: "sp1", platform: "LinkedIn", title: "From wireframe to a thoughtful homepage",
        summary: "The bit nobody shows: three rounds of nav before the simple one.",
        when: at(1, "09:00"), status: "scheduled" },
      { id: "sp2", platform: "LinkedIn", title: "Three small accessibility wins",
        summary: null, when: at(3, "10:00"), status: "draft" },
      { id: "sp3", platform: "Bluesky", title: "Offline-first is mostly about trust",
        summary: null, when: at(4, "12:00"), status: "draft" },
    ],
    threads: [
      { id: "dt2", client: "Luma Studio", logo: null, subject: "This month’s hours",
        preview: "What happens if someone edits the same record on two devices?",
        unread: 1, at: at(-1, "16:20") },
      { id: "dt1", client: "Forma", logo: null, subject: "Product photography",
        preview: "Thursday moved. I will chase the photographer today.",
        unread: 1, at: at(-2, "09:15") },
    ],
  };
}

/**
 * A week's worth of blocks, so the calendar has a shape to show.
 *
 * Built relative to the Monday of whatever week is being asked for, so
 * paging backwards and forwards shows a plausible week rather than one
 * empty screen and one full one.
 */
export function demoBlocks(from: Date, to: Date): Block[] {
  const monday = new Date(from);
  const on = (dayOffset: number, hhmm: string) => {
    const d = new Date(monday.getTime() + dayOffset * day);
    const [h, m] = hhmm.split(":").map(Number);
    d.setUTCHours(h, m, 0, 0);
    return d.toISOString();
  };

  const week: Block[] = [
    { id: "cb1", title: "Deep work", kind: "client", project: "Forma website", from: on(0, "09:00"), to: on(0, "11:00") },
    { id: "cb2", title: "Design check-in", kind: "call", project: "Forma website", from: on(0, "11:30"), to: on(0, "12:00") },
    { id: "cb3", title: "Admin and invoices", kind: "admin", project: null, from: on(0, "16:00"), to: on(0, "17:00") },
    { id: "cb4", title: "Lighting chapter", kind: "development", project: "Creative development", from: on(1, "09:00"), to: on(1, "12:30") },
    { id: "cb5", title: "Retainer catch-up", kind: "call", project: "Luma identity", from: on(1, "11:00"), to: on(1, "11:45") },
    { id: "cb6", title: "Homepage design", kind: "client", project: "Forma website", from: on(2, "09:30"), to: on(2, "13:00") },
    { id: "cb7", title: "Three.js course", kind: "development", project: null, from: on(2, "16:00"), to: on(2, "17:00") },
    { id: "cb8", title: "Handover docs", kind: "client", project: "Luma identity", from: on(3, "10:00"), to: on(3, "12:00") },
    { id: "cb9", title: "Three.js course", kind: "development", project: null, from: on(4, "09:00"), to: on(4, "10:30") },
  ];

  return week.filter((b) => b.from >= from.toISOString() && b.from < to.toISOString());
}

/** The same three clients, seen from Finances. */
export function demoFinances(now: Date): Finances {
  return {
    monthLabel: new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London", month: "long", year: "numeric",
    }).format(now),
    income: 4500,
    outgoings: 215,
    owed: 2400,
    taxPct: 25,
    weeks: [
      { label: "Week 1", income: 3600, outgoings: 180 },
      { label: "Week 2", income: 0, outgoings: 20 },
      { label: "Week 3", income: 900, outgoings: 0 },
      { label: "Week 4", income: 0, outgoings: 15 },
      { label: "Week 5", income: 0, outgoings: 0 },
    ],
    invoices: [
      { id: "i1", number: "HF-0001", client: "Forma", amount: 3600, status: "paid", due: date(-20), late: 0, chases: 0 },
      { id: "i2", number: "HF-0002", client: "Forma", amount: 2400, status: "sent", due: date(-18), late: 18, chases: 1 },
      { id: "i3", number: "HF-0003", client: "Luma Studio", amount: 900, status: "paid", due: date(2), late: 0, chases: 0 },
      { id: "i4", number: "HF-0004", client: "Luma Studio", amount: 900, status: "draft", due: date(14), late: 0, chases: 0 },
    ],
    quotes: [
      { id: "q1", number: "HF-Q-0003", client: "Forma", title: "Phase 2: shop and checkout", amount: 5400, status: "sent", validUntil: date(12) },
      { id: "q2", number: "HF-Q-0004", client: "North Studio", title: "Brand refresh", amount: 2800, status: "draft", validUntil: null },
    ],
    expenses: [
      { id: "e1", description: "Figma Professional", supplier: "Figma", amount: 15, date: date(-1), recurring: "monthly", receipt: true },
      { id: "e2", description: "Supabase Pro", supplier: "Supabase", amount: 20, date: date(-4), recurring: "monthly", receipt: true },
      { id: "e3", description: "Accountant", supplier: "Fenwick", amount: 180, date: date(-9), recurring: null, receipt: false },
    ],
    currency: "GBP",
  };
}

/** The same three, seen from Clients. */

/** The same three, seen from Clients. */
export function demoClients(): Client[] {
  // Your own work has no client, so it has no row here. Mapping every
  // project onto a client is what would put "Your own work" in the
  // client list as if it were somebody you invoice.
  const projects = demoProjects().filter((p) => p.client.id !== "");
  const money: Record<string, Client["money"]> = {
    "demo-c-forma": { invoiced: 6000, paid: 3600, owed: 2400, overdue: 2400 },
    "demo-c-luma": { invoiced: 1800, paid: 900, owed: 900, overdue: 0 },
  };
  const phones: Record<string, string | null> = {
    "demo-c-forma": "+44 7700 900412",
    "demo-c-luma": "+44 7700 900188",
  };

  return projects.map((p) => ({
    id: p.client.id,
    name: p.client.name,
    company: p.client.company,
    contact: p.client.contact,
    email: p.client.email,
    phone: phones[p.client.id] ?? null,
    website: p.client.id === "demo-c-forma" ? "forma.studio" : null,
    timeZone: p.client.timeZone,
    hours: p.client.hours,
    notes: p.client.id === "demo-c-forma"
      ? "Prefers email to calls. Sign-off goes through Mia, never the wider team."
      : "On a retainer: eight hours a month, and she will ask what is left.",
    archived: false,
    since: at(p.client.id === "demo-c-luma" ? -120 : -60),
    projects: [{
      id: p.id,
      name: p.name,
      stage: p.stage ? p.stage[0].toUpperCase() + p.stage.slice(1) : null,
      status: p.status,
      kind: p.kind,
      waiting: p.tasks.filter((t) => t.status === "blocked").length,
    }],
    money: money[p.client.id],
    lastMet: p.notes[0]
      ? { title: p.notes[0].title, at: p.notes[0].metAt as string, days: 1 }
      : null,
  }));
}

/** Three kinds of note, and one goal with hours behind it. */
export function demoNotes(): Notebook {
  const projects = demoProjects();
  const forma = projects[0];

  return {
    notes: [
      {
        id: "dn1", kind: "personal", title: "Ideas to come back to",
        body: "Try a case study that explains the why, not just the finished screens.\n"
            + "Make time for a small creative experiment each Friday.\n"
            + "Progress isn't always something you can measure.",
        decisions: null, nextSteps: null, metAt: null, updatedAt: at(0, "08:40"),
        project: null, client: null,
      },
      {
        id: "dn2", kind: "personal", title: "Rates, next year",
        body: "Day rate hasn't moved in eighteen months. Work out what the retainer "
            + "actually costs me in hours before the January conversations.",
        decisions: null, nextSteps: null, metAt: null, updatedAt: at(-6, "19:10"),
        project: null, client: null,
      },
      {
        id: "dn3", kind: "development", title: "Three.js: scenes and cameras",
        body: "Scene, camera, renderer. The camera is the thing I keep getting wrong — "
            + "position is world space, lookAt happens after.",
        decisions: null, nextSteps: null, metAt: null, updatedAt: at(-3, "17:05"),
        project: null, client: null,
      },
      {
        id: "dn4", kind: "meeting", title: forma.notes[0].title,
        body: null,
        decisions: forma.notes[0].decisions,
        nextSteps: forma.notes[0].nextSteps,
        metAt: forma.notes[0].metAt, updatedAt: forma.notes[0].metAt as string,
        project: { id: forma.id, name: forma.name },
        client: { id: forma.client.id, name: forma.client.name },
      },
      {
        id: "dn5", kind: "meeting", title: "Retainer review",
        body: null,
        decisions: "Eight hours a month stays. Newsletter template comes out of it.",
        nextSteps: "Ada: send the copy\nAlex: quote the extra landing page separately",
        metAt: at(-54, "15:00"), updatedAt: at(-54, "15:00"),
        project: { id: projects[2].id, name: projects[2].name },
        client: { id: projects[2].client.id, name: projects[2].client.name },
      },
    ],
    goals: [
      {
        id: "dg1",
        title: "Build confidence in creative development",
        detail: "Complete 10 hours of the Three.js course.",
        targetHours: 10,
        loggedMins: 360,
        next: at(3, "16:00"),
        achieved: false,
      },
    ],
  };
}

/** A fortnight with some gaps in it, which is the point. */
export function demoSocial(): Plan {
  const accounts = [
    { id: "sa-li", platform: "LinkedIn", handle: "@alexmorgan" },
    { id: "sa-ig", platform: "Instagram", handle: "@alex.makes" },
    { id: "sa-bs", platform: "Bluesky", handle: "@alex.bsky.social" },
  ];

  const posts: Plan["posts"] = [
    { id: "sp1", accountId: "sa-li", platform: "LinkedIn",
      title: "From wireframe to a thoughtful homepage",
      body: "The bit nobody shows: three rounds of nav before the simple one.",
      format: "text", status: "scheduled", plannedFor: at(1, "09:00"), project: "Forma website" },
    { id: "sp2", accountId: "sa-li", platform: "LinkedIn",
      title: "Three small accessibility wins", body: null,
      format: "carousel", status: "draft", plannedFor: at(3, "10:00"), project: null },
    { id: "sp3", accountId: "sa-bs", platform: "Bluesky",
      title: "Offline-first is mostly about trust", body: null,
      format: "text", status: "draft", plannedFor: at(4, "12:00"), project: "Creative development" },
    { id: "sp4", accountId: "sa-ig", platform: "Instagram",
      title: "Behind the scenes: the Luma guidelines", body: null,
      format: "carousel", status: "scheduled", plannedFor: at(8, "11:00"), project: "Luma identity" },
    { id: "sp5", accountId: "sa-li", platform: "LinkedIn",
      title: "What a discovery workshop actually costs", body: null,
      format: "text", status: "idea", plannedFor: null, project: null },
    { id: "sp6", accountId: "sa-bs", platform: "Bluesky",
      title: "The composite foreign key story", body: null,
      format: "text", status: "idea", plannedFor: null, project: null },
    { id: "sp7", accountId: "sa-ig", platform: "Instagram",
      title: "Workspace, end of year", body: null,
      format: "image", status: "idea", plannedFor: null, project: null },
  ];

  return { accounts, posts };
}

/** Two threads, one of them waiting on you. */
export function demoInbox(): Thread[] {
  const [forma, , luma] = demoProjects();

  return [
    {
      id: "dt2", subject: "This month\u2019s hours",
      client: { id: luma.client.id, name: luma.client.name },
      project: { id: luma.id, name: luma.name },
      lastAt: at(-1, "16:20"), unread: 1,
      messages: [
        { id: "dm4", author: "client", authorName: "Ada Shah",
          body: "How many of this month\u2019s hours are left? Hoping to squeeze in the newsletter template.",
          at: at(-1, "16:20"), readByOwner: false },
      ],
    },
    {
      id: "dt1", subject: "Product photography",
      client: { id: forma.client.id, name: forma.client.name },
      project: { id: forma.id, name: forma.name },
      lastAt: at(-2, "09:15"), unread: 1,
      messages: [
        { id: "dm1", author: "owner", authorName: "You",
          body: "Morning Mia — the homepage is nearly there. The last thing I need is the "
              + "product photography; happy to work from anything you have, even phone shots.",
          at: at(-9, "08:30"), readByOwner: true },
        { id: "dm2", author: "client", authorName: "Mia Chen",
          body: "Sorry, been flat out. The shoot is Thursday so I should have something by the weekend.",
          at: at(-7, "11:02"), readByOwner: true },
        { id: "dm3", author: "client", authorName: "Mia Chen",
          body: "Thursday moved. I will chase the photographer today.",
          at: at(-2, "09:15"), readByOwner: false },
      ],
    },
  ];
}
