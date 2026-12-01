import "server-only";
import { connection } from "next/server";
import { db } from "./supabase/server";
import { getViewer } from "./session";
import { demoBlocks } from "./demo";
import type { Block } from "./calendar";

/**
 * Every block between two instants.
 *
 * The range is passed in rather than worked out here: the calendar knows
 * which week it is showing, and a data function that decides for itself
 * is a data function you cannot page backwards with.
 */
export async function loadSchedule(from: Date, to: Date): Promise<Block[]> {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return demoBlocks(from, to);

  const supabase = await db();
  const { data } = await supabase
    .from("time_blocks")
    .select("id, title, kind, starts_at, ends_at, projects(name)")
    .gte("starts_at", from.toISOString())
    .lt("starts_at", to.toISOString())
    .order("starts_at");

  /* eslint-disable @typescript-eslint/no-explicit-any */
  return ((data ?? []) as any[]).map((b) => ({
    id: b.id,
    title: b.title,
    kind: b.kind,
    project: b.projects?.name ?? null,
    from: b.starts_at,
    to: b.ends_at,
  }));
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
