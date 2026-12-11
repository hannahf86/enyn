import "server-only";
import { connection } from "next/server";
import { db } from "./supabase/server";
import { getViewer } from "./session";
import { demoProjects } from "./demo";
import { isoDate, weekRange } from "./dates";

/**
 * What a project with no client is called on screen.
 *
 * Not "—". A dash reads as a field somebody forgot to fill in; this is
 * a deliberate kind of project — your own development, the studio site
 * — and it should say so in the same place a client's name would.
 */
export const OWN_WORK = "Your own work";

export type StageKey = "discovery" | "design" | "build" | "handover";

export type Milestone = {
  id: string;
  name: string;
  status: "not_started" | "in_progress" | "complete";
  due: string | null;
  stage: StageKey;
};

export type Task = {
  id: string;
  title: string;
  status: "not_started" | "scheduled" | "in_progress" | "blocked" | "complete";
  due: string | null;
  milestone: string | null;
  blockedAt: string | null;
  blockedOn: string | null;
};

export type ProjectFile = {
  id: string;
  name: string;
  description: string | null;
  link: string | null;
  kind: string;
  size: number | null;
};

export type MeetingNote = {
  id: string;
  title: string;
  metAt: string | null;
  decisions: string | null;
  nextSteps: string | null;
};

export type TimeBlock = {
  id: string;
  title: string;
  kind: string;
  from: string;
  to: string;
};

export type TimeEntry = {
  id: string;
  date: string;
  minutes: number;
  note: string | null;
  billable: boolean;
};

export type ProjectTime = {
  /** This week, which is the question the bar on the card answers. */
  weekPlanned: number;
  weekLogged: number;
  /** Since the project started, which is the question invoicing asks. */
  totalLogged: number;
  totalBillable: number;
  blocks: TimeBlock[];
  entries: TimeEntry[];
};

export type Project = {
  id: string;
  name: string;
  summary: string | null;
  kind: "project" | "retainer";
  status: string;
  stage: StageKey | null;
  due: string | null;
  fee: number | null;
  retainerHours: number | null;
  client: {
    id: string;
    /** Who you invoice. */
    name: string;
    company: string | null;
    /** Who you actually talk to. */
    contact: string | null;
    email: string | null;
    timeZone: string | null;
    hours: string | null;
  };
  milestones: Milestone[];
  tasks: Task[];
  files: ProjectFile[];
  notes: MeetingNote[];
  time: ProjectTime;
  money: { invoiced: number; paid: number; overdue: number };
};

export const STAGES: { key: StageKey; name: string }[] = [
  { key: "discovery", name: "Discovery" },
  { key: "design", name: "Design" },
  { key: "build", name: "Build" },
  { key: "handover", name: "Handover" },
];

/**
 * Every project, with enough on each to fill a row.
 *
 * Falls back to a worked example when no database is configured, so the
 * screens can be designed and reviewed before anyone has stood one up.
 * The moment real credentials exist this path is dead — see lib/demo.ts.
 */
export async function loadProjects(): Promise<Project[]> {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return demoProjects();

  const supabase = await db();
  const [projects, milestones, tasks, invoices, blocks, entries, files, notes] =
    await Promise.all([
      supabase.from("projects").select(
        "id, name, summary, kind, status, due_date, fee, retainer_hours, stage_id," +
          " stages(key), clients(id, name, company, contact_name, email, time_zone, hours_from, hours_to)",
      ).eq("archived", false).order("created_at"),
      supabase.from("milestones").select("id, project_id, name, status, due_date, stages(key)").order("order_index"),
      supabase.from("tasks").select("id, project_id, title, status, due_date, blocked_at, blocked_on, milestones(name)").order("order_index"),
      supabase.from("invoices").select("project_id, amount, status, due_date"),
      supabase.from("time_blocks").select("id, project_id, title, kind, starts_at, ends_at").order("starts_at"),
      supabase.from("time_entries").select("id, project_id, minutes, note, entry_date, billable").order("entry_date", { ascending: false }),
      supabase.from("files").select("id, project_id, name, description, link_url, file_type, file_size"),
      supabase.from("notes").select("id, project_id, title, met_at, decisions, next_steps").eq("kind", "meeting").order("met_at", { ascending: false }),
    ]);

  const now = new Date();
  const today = isoDate(now);
  const week = weekRange(now);
  const by = <T extends { project_id: string | null }>(rows: T[] | null, id: string) =>
    (rows ?? []).filter((r) => r.project_id === id);

  /* eslint-disable @typescript-eslint/no-explicit-any */
  return ((projects.data ?? []) as any[]).map((p): Project => {
    const inv = by(invoices.data as any[], p.id);
    return {
      id: p.id,
      name: p.name,
      summary: p.summary,
      kind: p.kind,
      status: p.status,
      stage: p.stages?.key ?? null,
      due: p.due_date,
      fee: p.fee === null ? null : Number(p.fee),
      retainerHours: p.retainer_hours === null ? null : Number(p.retainer_hours),
      client: {
        id: p.clients?.id ?? "",
        name: p.clients?.name ?? OWN_WORK,
        company: p.clients?.company ?? null,
        contact: p.clients?.contact_name ?? null,
        email: p.clients?.email ?? null,
        timeZone: p.clients?.time_zone ?? null,
        hours:
          p.clients?.hours_from && p.clients?.hours_to
            ? `${String(p.clients.hours_from).slice(0, 5)}–${String(p.clients.hours_to).slice(0, 5)}`
            : null,
      },
      milestones: by(milestones.data as any[], p.id).map((m: any) => ({
        id: m.id, name: m.name, status: m.status, due: m.due_date,
        stage: (m.stages?.key ?? "discovery") as StageKey,
      })),
      tasks: by(tasks.data as any[], p.id).map((t: any) => ({
        id: t.id, title: t.title, status: t.status, due: t.due_date,
        milestone: t.milestones?.name ?? null,
        blockedAt: t.blocked_at, blockedOn: t.blocked_on,
      })),
      files: by(files.data as any[], p.id).map((f: any) => ({
        id: f.id, name: f.name, description: f.description, link: f.link_url,
        kind: f.link_url ? "link" : (f.file_type ?? "file"), size: f.file_size,
      })),
      notes: by(notes.data as any[], p.id).map((n: any) => ({
        id: n.id, title: n.title, metAt: n.met_at,
        decisions: n.decisions, nextSteps: n.next_steps,
      })),
      time: shapeTime(
        by(blocks.data as any[], p.id) as any[],
        by(entries.data as any[], p.id) as any[],
        week,
      ),
      money: {
        invoiced: inv.filter((i: any) => i.status !== "draft").reduce((n: number, i: any) => n + Number(i.amount), 0),
        paid: inv.filter((i: any) => i.status === "paid").reduce((n: number, i: any) => n + Number(i.amount), 0),
        overdue: inv.filter((i: any) => i.status === "sent" && i.due_date < today)
          .reduce((n: number, i: any) => n + Number(i.amount), 0),
      },
    };
  });
  /* eslint-enable @typescript-eslint/no-explicit-any */
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function shapeTime(
  blocks: any[], entries: any[], week: { from: Date; to: Date },
): ProjectTime {
  const mins = (b: any) => (Date.parse(b.ends_at) - Date.parse(b.starts_at)) / 60000;
  const thisWeek = blocks.filter(
    (b) => b.starts_at >= week.from.toISOString() && b.starts_at < week.to.toISOString(),
  );
  const weekEntries = entries.filter(
    (e) => e.entry_date >= isoDate(week.from) && e.entry_date < isoDate(week.to),
  );

  return {
    weekPlanned: thisWeek.reduce((n, b) => n + mins(b), 0),
    weekLogged: weekEntries.reduce((n, e) => n + e.minutes, 0),
    totalLogged: entries.reduce((n, e) => n + e.minutes, 0),
    totalBillable: entries.filter((e) => e.billable).reduce((n, e) => n + e.minutes, 0),
    blocks: thisWeek.map((b) => ({
      id: b.id, title: b.title, kind: b.kind, from: b.starts_at, to: b.ends_at,
    })),
    entries: entries.slice(0, 12).map((e) => ({
      id: e.id, date: e.entry_date, minutes: e.minutes,
      note: e.note, billable: e.billable,
    })),
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export async function loadProject(id: string): Promise<Project | null> {
  const all = await loadProjects();
  // Someone else's project is not found rather than forbidden — a 403
  // confirms the thing exists. Row-level security makes that the natural
  // answer here rather than a thing to remember.
  return all.find((p) => p.id === id) ?? null;
}
