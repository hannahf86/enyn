import "server-only";
import { connection } from "next/server";
import { db } from "./supabase/server";
import { getViewer } from "./session";
import { demoSocial } from "./demo";
import { addDays, isoDate, startOfDay } from "./dates";

export type Account = { id: string; platform: string; handle: string | null };

export type Post = {
  id: string;
  accountId: string;
  platform: string;
  title: string;
  body: string | null;
  format: string;
  status: "idea" | "draft" | "scheduled" | "posted";
  plannedFor: string | null;
  project: string | null;
};

export type Plan = { accounts: Account[]; posts: Post[] };

export async function loadSocial(): Promise<Plan> {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return demoSocial();

  const supabase = await db();
  const [accounts, posts] = await Promise.all([
    supabase.from("social_accounts").select("id, platform, handle").order("order_index"),
    supabase.from("social_posts")
      .select("id, account_id, title, body, format, status, planned_for, social_accounts(platform), projects(name)")
      .order("planned_for", { ascending: true, nullsFirst: false }),
  ]);

  /* eslint-disable @typescript-eslint/no-explicit-any */
  return {
    accounts: ((accounts.data ?? []) as any[]).map((a) => ({
      id: a.id, platform: a.platform, handle: a.handle,
    })),
    posts: ((posts.data ?? []) as any[]).map((p): Post => ({
      id: p.id, accountId: p.account_id, platform: p.social_accounts?.platform ?? "—",
      title: p.title, body: p.body, format: p.format, status: p.status,
      plannedFor: p.planned_for, project: p.projects?.name ?? null,
    })),
  };
  /* eslint-enable @typescript-eslint/no-explicit-any */
}

/**
 * The next fortnight, a day at a time.
 *
 * Fourteen days because the useful question is not "what is scheduled"
 * but "where are the holes" — and a week is too short to see a pattern
 * while a month is too long to do anything about.
 */
export function fortnight(from: Date): Date[] {
  const start = startOfDay(from);
  return Array.from({ length: 14 }, (_, i) => addDays(start, i));
}

export function postsOn(posts: Post[], day: Date): Post[] {
  const key = isoDate(day);
  return posts.filter((p) => p.plannedFor && isoDate(new Date(p.plannedFor)) === key);
}
