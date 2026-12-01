import "server-only";
import { connection } from "next/server";
import { db } from "./supabase/server";
import { getViewer, type Viewer } from "./session";
import { demoToday } from "./demo";
import {
  addDays, daysSince, isoDate, startOfDay, weekRange,
} from "./dates";

export type DueTask = { id: string; title: string; project: string | null; due: string | null };
export type Block = { id: string; title: string; project: string | null; from: string; to: string; kind: string };
export type Waiting = { id: string; title: string; project: string | null; days: number };
export type Owed = { id: string; number: string; client: string; amount: number; days: number };
export type ProjectLine = { id: string; name: string; stage: string | null; planned: number; logged: number };
export type Post = { id: string; title: string; platform: string; when: string | null; status: string };

export type TodayData = {
  viewer: Viewer | null;
  now: Date;
  due: DueTask[];
  blocks: Block[];
  waiting: Waiting[];
  owed: Owed[];
  projects: ProjectLine[];
  posts: Post[];
  money: { income: number; outgoings: number; currency: string };
};


/**
 * Everything the Today screen shows, in one pass.
 *
 * Note what is absent from every query below: any mention of a workspace.
 * Row-level security has already decided what these selects can see, so
 * the filters here are about *what you asked for* — this week, still
 * open, not yet paid — and never about who you are. That separation is
 * the whole point of putting the boundary in the database: forgetting a
 * filter here returns the wrong rows, not somebody else's.
 */
export async function loadToday(): Promise<TodayData> {
  // Request time, said out loud. Reading the clock is enough to make
  // this unprerenderable even before the session is read, and "this week"
  // baked into a static shell would be last week by Monday.
  await connection();

  const now = new Date();
  const viewer = await getViewer();
  // No database yet: show the worked example rather than eight empty
  // cards. Dies the moment real credentials exist. See lib/demo.ts.
  if (!viewer) return demoToday(now);

  const supabase = await db();
  const week = weekRange(now);
  const dayStart = startOfDay(now);
  const dayEnd = addDays(dayStart, 1);
  const monthStart = isoDate(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)));

  const [tasks, blocks, invoices, projects, posts, paid, spent] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, due_date, status, blocked_at, projects(name)")
      .is("completed_at", null)
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(50),
    supabase
      .from("time_blocks")
      .select("id, title, kind, starts_at, ends_at, projects(name)")
      .gte("starts_at", dayStart.toISOString())
      .lt("starts_at", dayEnd.toISOString())
      .order("starts_at"),
    supabase
      .from("invoices")
      .select("id, number, amount, due_date, clients(name)")
      .eq("status", "sent")
      .lt("due_date", isoDate(now))
      .order("due_date"),
    supabase
      .from("projects")
      .select("id, name, stages(name)")
      .eq("status", "active")
      .eq("archived", false)
      .limit(8),
    supabase
      .from("social_posts")
      .select("id, title, status, planned_for, social_accounts(platform)")
      .in("status", ["draft", "scheduled"])
      .gte("planned_for", dayStart.toISOString())
      .lt("planned_for", addDays(dayStart, 7).toISOString())
      .order("planned_for"),
    supabase.from("invoices").select("amount").eq("status", "paid").gte("paid_date", monthStart),
    supabase.from("expenses").select("amount").gte("spent_on", monthStart),
  ]);

  type TaskRow = {
    id: string; title: string; due_date: string | null; status: string;
    blocked_at: string | null; projects: { name: string } | null;
  };
  const taskRows = (tasks.data ?? []) as unknown as TaskRow[];

  // Planned and logged minutes per project, for this week. Summed here
  // rather than in SQL: one freelancer's week is tens of rows, and a view
  // would be a thing to keep in step with every change to either table.
  const [weekBlocks, weekEntries] = await Promise.all([
    supabase
      .from("time_blocks")
      .select("project_id, starts_at, ends_at")
      .gte("starts_at", week.from.toISOString())
      .lt("starts_at", week.to.toISOString()),
    supabase
      .from("time_entries")
      .select("project_id, minutes")
      .gte("entry_date", isoDate(week.from))
      .lt("entry_date", isoDate(week.to)),
  ]);

  const planned = new Map<string, number>();
  for (const b of (weekBlocks.data ?? []) as { project_id: string | null; starts_at: string; ends_at: string }[]) {
    if (!b.project_id) continue;
    const mins = (Date.parse(b.ends_at) - Date.parse(b.starts_at)) / 60000;
    planned.set(b.project_id, (planned.get(b.project_id) ?? 0) + mins);
  }
  const logged = new Map<string, number>();
  for (const e of (weekEntries.data ?? []) as { project_id: string | null; minutes: number }[]) {
    if (!e.project_id) continue;
    logged.set(e.project_id, (logged.get(e.project_id) ?? 0) + e.minutes);
  }

  return {
    viewer,
    now,
    due: taskRows
      .filter((t) => t.status !== "blocked" && t.due_date && t.due_date < isoDate(week.to))
      .slice(0, 5)
      .map((t) => ({ id: t.id, title: t.title, project: t.projects?.name ?? null, due: t.due_date })),
    waiting: taskRows
      .filter((t) => t.status === "blocked" && t.blocked_at)
      .map((t) => ({
        id: t.id,
        title: t.title,
        project: t.projects?.name ?? null,
        days: daysSince(new Date(t.blocked_at as string), now),
      }))
      .sort((a, b) => b.days - a.days)
      .slice(0, 5),
    blocks: ((blocks.data ?? []) as unknown as {
      id: string; title: string; kind: string; starts_at: string; ends_at: string;
      projects: { name: string } | null;
    }[]).map((b) => ({
      id: b.id, title: b.title, kind: b.kind, from: b.starts_at, to: b.ends_at,
      project: b.projects?.name ?? null,
    })),
    owed: ((invoices.data ?? []) as unknown as {
      id: string; number: string; amount: number; due_date: string; clients: { name: string } | null;
    }[]).map((i) => ({
      id: i.id, number: i.number, amount: Number(i.amount),
      client: i.clients?.name ?? "—",
      days: daysSince(new Date(`${i.due_date}T12:00:00Z`), now),
    })),
    projects: ((projects.data ?? []) as unknown as {
      id: string; name: string; stages: { name: string } | null;
    }[]).map((p) => ({
      id: p.id, name: p.name, stage: p.stages?.name ?? null,
      planned: planned.get(p.id) ?? 0, logged: logged.get(p.id) ?? 0,
    })),
    posts: ((posts.data ?? []) as unknown as {
      id: string; title: string; status: string; planned_for: string | null;
      social_accounts: { platform: string } | null;
    }[]).map((p) => ({
      id: p.id, title: p.title, status: p.status, when: p.planned_for,
      platform: p.social_accounts?.platform ?? "—",
    })),
    money: {
      income: ((paid.data ?? []) as { amount: number }[]).reduce((n, r) => n + Number(r.amount), 0),
      outgoings: ((spent.data ?? []) as { amount: number }[]).reduce((n, r) => n + Number(r.amount), 0),
      currency: "GBP",
    },
  };
}
