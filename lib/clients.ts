import "server-only";
import { connection } from "next/server";
import { db } from "./supabase/server";
import { getViewer } from "./session";
import { demoClients } from "./demo";
import { daysSince, isoDate, startOfDay } from "./dates";

export type ClientProject = {
  id: string;
  name: string;
  stage: string | null;
  status: string;
  kind: "project" | "retainer";
  waiting: number;
};

export type Client = {
  id: string;
  name: string;
  company: string | null;
  contact: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  timeZone: string | null;
  hours: string | null;
  notes: string | null;
  archived: boolean;
  since: string;
  projects: ClientProject[];
  money: { invoiced: number; paid: number; owed: number; overdue: number };
  /** The last time you sat down with them, and how long ago that was. */
  lastMet: { title: string; at: string; days: number } | null;
};

export async function loadClients(): Promise<Client[]> {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return demoClients();

  const supabase = await db();
  const now = new Date();
  const today = isoDate(startOfDay(now));

  const [clients, projects, invoices, tasks, notes] = await Promise.all([
    supabase.from("clients").select("*").order("name"),
    supabase.from("projects").select("id, client_id, name, status, kind, archived, stages(name)"),
    supabase.from("invoices").select("client_id, amount, status, due_date"),
    supabase.from("tasks").select("project_id, status"),
    supabase.from("notes").select("client_id, title, met_at").eq("kind", "meeting").order("met_at", { ascending: false }),
  ]);

  /* eslint-disable @typescript-eslint/no-explicit-any */
  const projectRows = (projects.data ?? []) as any[];
  const taskRows = (tasks.data ?? []) as any[];

  return ((clients.data ?? []) as any[]).map((c): Client => {
    const mine = projectRows.filter((p) => p.client_id === c.id && !p.archived);
    const bills = ((invoices.data ?? []) as any[]).filter((i) => i.client_id === c.id);
    const met = ((notes.data ?? []) as any[]).find((n) => n.client_id === c.id && n.met_at);

    return {
      id: c.id,
      name: c.name,
      company: c.company,
      contact: c.contact_name,
      email: c.email,
      phone: c.phone,
      website: c.website,
      timeZone: c.time_zone,
      hours: c.hours_from && c.hours_to
        ? `${String(c.hours_from).slice(0, 5)}–${String(c.hours_to).slice(0, 5)}`
        : null,
      notes: c.notes,
      archived: c.archived,
      since: c.created_at,
      projects: mine.map((p): ClientProject => ({
        id: p.id,
        name: p.name,
        stage: p.stages?.name ?? null,
        status: p.status,
        kind: p.kind,
        waiting: taskRows.filter((t) => t.project_id === p.id && t.status === "blocked").length,
      })),
      money: {
        invoiced: bills.filter((i) => i.status !== "draft").reduce((n, i) => n + Number(i.amount), 0),
        paid: bills.filter((i) => i.status === "paid").reduce((n, i) => n + Number(i.amount), 0),
        owed: bills.filter((i) => i.status === "sent").reduce((n, i) => n + Number(i.amount), 0),
        overdue: bills.filter((i) => i.status === "sent" && i.due_date && i.due_date < today)
          .reduce((n, i) => n + Number(i.amount), 0),
      },
      lastMet: met
        ? { title: met.title, at: met.met_at, days: daysSince(new Date(met.met_at), now) }
        : null,
    };
  });
  /* eslint-enable @typescript-eslint/no-explicit-any */
}

export async function loadClient(id: string): Promise<Client | null> {
  const all = await loadClients();
  return all.find((c) => c.id === id) ?? null;
}
