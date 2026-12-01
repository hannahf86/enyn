import "server-only";
import { connection } from "next/server";
import { db } from "./supabase/server";
import { getViewer } from "./session";
import { demoNotes } from "./demo";

export type Note = {
  id: string;
  kind: "personal" | "development" | "meeting";
  title: string;
  body: string | null;
  decisions: string | null;
  nextSteps: string | null;
  metAt: string | null;
  updatedAt: string;
  project: { id: string; name: string } | null;
  client: { id: string; name: string } | null;
};

export type Goal = {
  id: string;
  title: string;
  detail: string | null;
  targetHours: number;
  loggedMins: number;
  /** The next hour you have actually booked for it. */
  next: string | null;
  achieved: boolean;
};

export type Notebook = { notes: Note[]; goals: Goal[] };

export async function loadNotes(): Promise<Notebook> {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return demoNotes();

  const supabase = await db();
  const now = new Date().toISOString();

  const [notes, goals, entries, blocks] = await Promise.all([
    supabase.from("notes")
      .select("id, kind, title, body, decisions, next_steps, met_at, updated_at," +
              " projects(id, name), clients(id, name)")
      .order("updated_at", { ascending: false }),
    supabase.from("goals").select("*").order("period_start", { ascending: false }),
    supabase.from("time_entries").select("goal_id, minutes").not("goal_id", "is", null),
    supabase.from("time_blocks").select("goal_id, starts_at")
      .not("goal_id", "is", null).gte("starts_at", now).order("starts_at"),
  ]);

  /* eslint-disable @typescript-eslint/no-explicit-any */
  const entryRows = (entries.data ?? []) as any[];
  const blockRows = (blocks.data ?? []) as any[];

  return {
    notes: ((notes.data ?? []) as any[]).map((n): Note => ({
      id: n.id, kind: n.kind, title: n.title, body: n.body,
      decisions: n.decisions, nextSteps: n.next_steps,
      metAt: n.met_at, updatedAt: n.updated_at,
      project: n.projects ? { id: n.projects.id, name: n.projects.name } : null,
      client: n.clients ? { id: n.clients.id, name: n.clients.name } : null,
    })),
    goals: ((goals.data ?? []) as any[]).map((g): Goal => ({
      id: g.id, title: g.title, detail: g.detail,
      targetHours: Number(g.target_hours),
      loggedMins: entryRows.filter((e) => e.goal_id === g.id)
        .reduce((n, e) => n + e.minutes, 0),
      next: blockRows.find((b) => b.goal_id === g.id)?.starts_at ?? null,
      achieved: Boolean(g.achieved_at),
    })),
  };
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
