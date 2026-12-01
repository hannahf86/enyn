// Studio dashboard queries
// Server-side reads for the Studio overview, scoped to the signed-in user by
// row-level security. Everything is fetched once in getDashboardData and shaped
// into the view models the widgets render.
//
// While the schema has not been applied yet, missing-table errors (42P01) are
// swallowed and the widgets fall back to empty states.
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type {
  ProjectPhase,
  InvoiceStatus,
  ApprovalState,
} from "@/lib/supabase/database.types";

export type MetricData = {
  overdueTasks: number;
  activeBuilds: number;
  clients: number;
  liveSites: number;
};
export type TaskView = {
  id: string;
  title: string;
  client: string;
  due: string;
  overdue: boolean;
};
export type WeekDay = { label: string; date: number; today: boolean };
export type AgendaView = {
  id: string;
  time: string;
  title: string;
  meta: string;
  confirmed: boolean;
};
export type ProjectView = {
  id: string;
  name: string;
  kind: string;
  phase: ProjectPhase;
  progress: number;
};
export type InvoiceView = {
  id: string;
  client: string;
  status: InvoiceStatus;
  amountPence: number;
};
export type MoneyData = { items: InvoiceView[]; totalPence: number; count: number };
export type ApprovalView = {
  id: string;
  title: string;
  client: string;
  state: ApprovalState;
};
export type ClientNoteView = {
  file: string;
  from: string;
  at: string;
  body: string;
  context: string;
};
export type TimeView = { id: string; client: string; usedMin: number; budgetMin: number };

export type DashboardData = {
  metrics: MetricData;
  tasksDue: TaskView[];
  week: WeekDay[];
  agenda: AgendaView[];
  pipeline: ProjectView[];
  money: MoneyData;
  approvals: ApprovalView[];
  note: ClientNoteView | null;
  time: TimeView[];
};

// Await a Supabase query and return its rows, tolerating a not-yet-created
// table (42P01) so the dashboard renders before the migration is applied.
async function rows<T>(
  query: PromiseLike<{ data: T[] | null; error: { code?: string; message: string } | null }>,
): Promise<T[]> {
  const { data, error } = await query;
  if (error) {
    if (error.code !== "42P01") {
      console.error("[studio] query error:", error.message);
    }
    return [];
  }
  return data ?? [];
}

const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const hhmm = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function isoDate(d: Date) {
  return d.toLocaleDateString("en-CA"); // YYYY-MM-DD
}

function currentWeek(): WeekDay[] {
  const now = new Date();
  const mondayOffset = (now.getDay() + 6) % 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() - mondayOffset);
  const labels = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
  const todayStr = isoDate(now);
  return labels.map((label, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return { label, date: d.getDate(), today: isoDate(d) === todayStr };
  });
}

function dueLabel(due: string | null, todayStr: string): { due: string; overdue: boolean } {
  if (!due) return { due: "—", overdue: false };
  if (due === todayStr) return { due: "Today", overdue: false };
  return {
    due: dayMonth.format(new Date(`${due}T00:00:00`)),
    overdue: due < todayStr,
  };
}

function noteDate(iso: string, todayStr: string): string {
  const d = new Date(iso);
  const time = hhmm.format(d);
  return isoDate(d) === todayStr ? `Today, ${time}` : `${dayMonth.format(d)}, ${time}`;
}

export async function getDashboardData(): Promise<DashboardData> {
  // Reads cookies and the current date, so render at request time.
  await connection();
  const supabase = await createClient();
  const todayStr = isoDate(new Date());

  // Foundations first — other sections join against these.
  const [clients, projects] = await Promise.all([
    rows(supabase.from("clients").select("*")),
    rows(supabase.from("projects").select("*")),
  ]);

  const clientName = new Map(clients.map((c) => [c.id, c.name] as const));
  const projectName = new Map(projects.map((p) => [p.id, p.name] as const));
  const projectClient = new Map(
    projects.map((p) => [p.id, p.client_id ? clientName.get(p.client_id) : undefined] as const),
  );
  const projectRetainer = new Map(projects.map((p) => [p.id, p.retainer_minutes] as const));

  const [tasks, invoices, timeEntries, approvals, notes, events] = await Promise.all([
    rows(
      supabase
        .from("tasks")
        .select("*")
        .neq("status", "done")
        .order("due_date", { ascending: true, nullsFirst: false })
        .limit(6),
    ),
    rows(
      supabase
        .from("invoices")
        .select("*")
        .neq("status", "paid")
        .order("issued_at", { ascending: true }),
    ),
    rows(supabase.from("time_entries").select("*")),
    rows(supabase.from("approvals").select("*").order("created_at", { ascending: true })),
    rows(
      supabase.from("client_notes").select("*").order("created_at", { ascending: false }).limit(1),
    ),
    rows(supabase.from("events").select("*").order("starts_at", { ascending: true }).limit(5)),
  ]);

  // Metrics
  const metrics: MetricData = {
    overdueTasks: tasks.filter((t) => t.due_date && t.due_date < todayStr).length,
    activeBuilds: projects.filter((p) => p.status === "active").length,
    clients: clients.length,
    liveSites: projects.filter((p) => p.is_live).length,
  };

  // Work due
  const tasksDue: TaskView[] = tasks.map((t) => {
    const { due, overdue } = dueLabel(t.due_date, todayStr);
    return {
      id: t.id,
      title: t.title,
      client: (t.client_id && clientName.get(t.client_id)) || "—",
      due,
      overdue,
    };
  });

  // Build pipeline — show client as the heading, project kind underneath.
  const pipeline: ProjectView[] = projects
    .filter((p) => p.status === "active")
    .map((p) => ({
      id: p.id,
      name: (p.client_id && clientName.get(p.client_id)) || p.name,
      kind: p.kind ?? p.name,
      phase: p.phase,
      progress: p.progress,
    }));

  // Money
  const moneyItems: InvoiceView[] = invoices.map((i) => ({
    id: i.id,
    client: (i.client_id && clientName.get(i.client_id)) || "—",
    status: i.status,
    amountPence: i.amount_pence,
  }));
  const money: MoneyData = {
    items: moneyItems,
    totalPence: moneyItems.reduce((sum, i) => sum + i.amountPence, 0),
    count: moneyItems.length,
  };

  // Time tracking — sum entries per project, only retainers (budget > 0).
  const usedByProject = new Map<string, number>();
  for (const e of timeEntries) {
    if (!e.project_id) continue;
    usedByProject.set(e.project_id, (usedByProject.get(e.project_id) ?? 0) + e.minutes);
  }
  const time: TimeView[] = projects
    .filter((p) => (projectRetainer.get(p.id) ?? 0) > 0)
    .map((p) => ({
      id: p.id,
      client: (p.client_id && clientName.get(p.client_id)) || p.name,
      usedMin: usedByProject.get(p.id) ?? 0,
      budgetMin: projectRetainer.get(p.id) ?? 0,
    }));

  // Approvals
  const approvalViews: ApprovalView[] = approvals.map((a) => ({
    id: a.id,
    title: a.title,
    client: (a.client_id && clientName.get(a.client_id)) || "—",
    state: a.state,
  }));

  // Latest client note
  const n = notes[0];
  const note: ClientNoteView | null = n
    ? {
        file: n.title ?? "Note",
        from: (n.client_id && clientName.get(n.client_id)) || "A client",
        at: noteDate(n.created_at, todayStr),
        body: n.body ?? "",
        context: [
          n.client_id ? clientName.get(n.client_id) : undefined,
          n.project_id ? projectName.get(n.project_id) : undefined,
        ]
          .filter(Boolean)
          .join(" · "),
      }
    : null;

  // Agenda
  const agenda: AgendaView[] = events.map((e) => ({
    id: e.id,
    time: hhmm.format(new Date(e.starts_at)),
    title: e.title,
    meta: `${
      (e.client_id && clientName.get(e.client_id)) ||
      (e.project_id && projectClient.get(e.project_id)) ||
      "Studio admin"
    } · ${e.duration_min} min`,
    confirmed: e.confirmed,
  }));

  return {
    metrics,
    tasksDue,
    week: currentWeek(),
    agenda,
    pipeline,
    money,
    approvals: approvalViews,
    note,
    time,
  };
}
