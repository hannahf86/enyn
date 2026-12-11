import "server-only";
import { connection } from "next/server";
import { db } from "./supabase/server";
import { getViewer, type Viewer } from "./session";
import { demoDashboard } from "./demo";
import { addDays, isoDate, londonWeekday, weekRange } from "./dates";
import { planWeek, type PlannableTask, type PlannedDay } from "./plan";
import { OWN_WORK } from "./projects";

/**
 * A day of the horizon with its work on it.
 *
 * Everything about what fits comes from `planWeek` — see lib/plan.ts,
 * which is where the rules live. This adds only the two things the card
 * needs that the planner has no business knowing: which weekday it is,
 * and a word for what the day is about.
 */
export type Day = PlannedDay & {
  weekday: number;
  /** What this day is for: its area, or failing that, the work on it. */
  focus: string | null;
};

export type ProjectLine = {
  id: string;
  client: string;
  name: string;
  stage: string | null;
  /** The tasks that are not yours to move. */
  waitingOn: { id: string; title: string; days: number }[];
};

export type Incoming = {
  id: string; client: string; description: string;
  amount: number; due: string | null; late: number;
};
export type Outgoing = {
  id: string; description: string; amount: number; recurring: string | null;
};

export type PostLine = {
  id: string; platform: string; title: string;
  summary: string | null; when: string | null; status: string;
};

export type Thread = {
  id: string; client: string; logo: string | null;
  subject: string; preview: string; unread: number; at: string;
};

export type Dashboard = {
  viewer: Viewer | null;
  greeting: string;
  now: Date;
  week: Day[];
  /** Due this week and nothing in it can hold them. Never silent. */
  unplaced: PlannableTask[];
  projects: ProjectLine[];
  money: { incoming: Incoming[]; outgoings: Outgoing[]; inTotal: number; outTotal: number };
  posts: PostLine[];
  threads: Thread[];
};

/** "Hannah", from whatever we actually know. */
export function firstName(displayName: string | null, email: string | null): string {
  const named = (displayName ?? "").trim();
  if (named) return named.split(/\s+/)[0];
  const local = (email ?? "").split("@")[0].split(/[.\-_]/)[0];
  return local ? local[0].toUpperCase() + local.slice(1) : "there";
}

/** Monday to Friday. The weekend is not a column on this card. */
const FOCUS: Record<string, string> = {
  client: "Client work",
  development: "Development",
  call: "Calls",
  admin: "Admin",
};

export async function loadDashboard(): Promise<Dashboard> {
  await connection();
  const now = new Date();
  const viewer = await getViewer();
  if (!viewer) return demoDashboard(now);

  const supabase = await db();
  const week = weekRange(now);
  const days = Array.from({ length: 5 }, (_, i) => addDays(week.from, i));
  const today = isoDate(now);

  const [blocks, tasks, projects, invoices, expenses, posts, threads, messages, workingDays] =
    await Promise.all([
      supabase.from("time_blocks").select("id, kind, task_id, starts_at, ends_at")
        .gte("starts_at", week.from.toISOString()).lt("starts_at", week.to.toISOString()),
      supabase.from("tasks")
        .select("id, title, due_date, status, blocked_at, estimate_mins, order_index, project_id, projects(name), areas(key)")
        .is("completed_at", null)
        .order("due_date", { nullsFirst: false }).order("order_index"),
      supabase.from("projects")
        .select("id, name, summary, clients(name), stages(name)")
        .eq("status", "active").eq("archived", false).order("created_at").limit(6),
      supabase.from("invoices")
        .select("id, number, amount, status, due_date, clients(name), invoice_line_items(description)")
        .in("status", ["sent", "draft"]).order("due_date"),
      supabase.from("expenses").select("id, description, amount, recurring, spent_on")
        .order("spent_on", { ascending: false }).limit(6),
      supabase.from("social_posts")
        .select("id, title, body, status, planned_for, social_accounts(platform)")
        .in("status", ["draft", "scheduled"]).order("planned_for").limit(8),
      supabase.from("conversations")
        .select("id, subject, last_message_at, clients(name, logo_url)")
        .is("closed_at", null).order("last_message_at", { ascending: false }).limit(5),
      supabase.from("messages").select("conversation_id, body, author, read_by_owner_at")
        .order("created_at"),
      supabase.from("working_days").select("weekday, work_mins, break_mins, areas(key, name)"),
    ]);

  /* eslint-disable @typescript-eslint/no-explicit-any */
  const taskRows = (tasks.data ?? []) as any[];
  const blockRows = (blocks.data ?? []) as any[];
  const messageRows = (messages.data ?? []) as any[];

  // --- The week ------------------------------------------------------
  // Planned in one pass, not day by day: a task that will not fit
  // Tuesday has to be able to land on Wednesday, and a loop over days
  // in isolation can only ever drop it.
  const blocksOn = (key: string) => blockRows
    .filter((b) => isoDate(new Date(b.starts_at)) === key);

  const weekDays = days.map((d) => {
    const key = isoDate(d);
    const weekday = londonWeekday(d);
    const row = ((workingDays.data ?? []) as any[])
      .find((w) => w.weekday === weekday) ?? { work_mins: 0, break_mins: 0, areas: null };

    const mine = blocksOn(key);
    const byKind = new Map<string, number>();
    for (const b of mine) {
      const mins = (Date.parse(b.ends_at) - Date.parse(b.starts_at)) / 60000;
      byKind.set(b.kind, (byKind.get(b.kind) ?? 0) + mins);
    }
    const top = [...byKind.entries()].sort((a, b) => b[1] - a[1])[0];

    return {
      weekday,
      topKind: top ? top[0] : null,
      day: {
        date: key,
        areaKey: row.areas?.key ?? null,
        areaName: row.areas?.name ?? null,
        workMins: row.work_mins,
        breakMins: row.break_mins,
        blockedMins: [...byKind.values()].reduce((n, m) => n + m, 0),
      },
    };
  });

  // Where a task already has an hour in the calendar. That pins it to
  // the day, and tells the planner not to count its estimate twice.
  const bookedOn = new Map<string, string>();
  for (const b of blockRows) {
    if (b.task_id) bookedOn.set(b.task_id, isoDate(new Date(b.starts_at)));
  }

  // Blocked tasks are left out: you cannot do them, so counting them
  // against your day would make it look full of work you are not
  // allowed to start. So is anything with no due date — it has no day
  // to appear on, and crowding the week with work you never promised
  // for a date is how a schedule stops being believable.
  const horizonEnd = isoDate(addDays(week.from, days.length - 1));
  const plannable: PlannableTask[] = taskRows
    .filter((t) => t.status !== "blocked" && t.due_date && t.due_date <= horizonEnd)
    .map((t) => ({
      id: t.id,
      title: t.title,
      project: t.projects?.name ?? null,
      estimateMins: t.estimate_mins ?? null,
      dueDate: t.due_date,
      areaKey: t.areas?.key ?? null,
      bookedOn: bookedOn.get(t.id) ?? null,
      orderIndex: t.order_index ?? 0,
    }));

  const plan = planWeek({ tasks: plannable, days: weekDays.map((w) => w.day) });

  return {
    viewer,
    greeting: firstName(viewer.displayName, viewer.email),
    now,
    week: plan.days.map((d, i): Day => ({
      ...d,
      weekday: weekDays[i].weekday,
      // The day's area is what it is *for*, which beats guessing from
      // whatever happens to be booked on it.
      focus: d.areaName
        ?? (weekDays[i].topKind
          ? (FOCUS[weekDays[i].topKind!] ?? weekDays[i].topKind)
          : null),
    })),
    unplaced: plan.unplaced,
    projects: ((projects.data ?? []) as any[]).map((p): ProjectLine => ({
      id: p.id,
      client: p.clients?.name ?? OWN_WORK,
      name: p.summary ?? p.name,
      stage: p.stages?.name ?? null,
      waitingOn: taskRows
        .filter((t) => t.project_id === p.id && t.status === "blocked" && t.blocked_at)
        .map((t) => ({
          id: t.id,
          title: t.title,
          days: Math.max(0, Math.round(
            (Date.parse(today) - Date.parse(t.blocked_at.slice(0, 10))) / 86_400_000)),
        })),
    })),
    money: (() => {
      const incoming = ((invoices.data ?? []) as any[]).map((i): Incoming => ({
        id: i.id,
        client: i.clients?.name ?? "—",
        description: i.invoice_line_items?.[0]?.description ?? i.number,
        amount: Number(i.amount),
        due: i.due_date,
        late: i.status === "sent" && i.due_date && i.due_date < today
          ? Math.round((Date.parse(today) - Date.parse(i.due_date)) / 86_400_000) : 0,
      }));
      const outgoings = ((expenses.data ?? []) as any[]).map((e): Outgoing => ({
        id: e.id, description: e.description, amount: Number(e.amount), recurring: e.recurring,
      }));
      return {
        incoming, outgoings,
        inTotal: incoming.reduce((n, i) => n + i.amount, 0),
        outTotal: outgoings.reduce((n, o) => n + o.amount, 0),
      };
    })(),
    posts: ((posts.data ?? []) as any[]).map((p): PostLine => ({
      id: p.id, platform: p.social_accounts?.platform ?? "—",
      title: p.title, summary: p.body, when: p.planned_for, status: p.status,
    })),
    threads: ((threads.data ?? []) as any[]).map((t): Thread => {
      const mine = messageRows.filter((m) => m.conversation_id === t.id);
      return {
        id: t.id,
        client: t.clients?.name ?? "—",
        logo: t.clients?.logo_url ?? null,
        subject: t.subject,
        preview: mine.at(-1)?.body ?? "",
        unread: mine.filter((m) => m.author === "client" && !m.read_by_owner_at).length,
        at: t.last_message_at,
      };
    }),
  };
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
