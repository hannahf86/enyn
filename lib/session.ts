import "server-only";
import { db } from "./supabase/server";

export type Viewer = {
  userId: string;
  email: string | null;
  displayName: string | null;
  workspaceId: string;
  workspaceName: string;
  role: "owner" | "client";
  cardLayout: string[];
};

/**
 * Who is looking, and which workspace they are in.
 *
 * Returns null when nobody is signed in. It does not redirect: during
 * development there is no login screen to redirect to, and a page that
 * decides for itself what to do with "nobody" is easier to reason about
 * than one that is teleported away mid-render.
 *
 * Note what this does NOT do: decide what the viewer may read. That is
 * row-level security's job. This answers "who" and "where", and the
 * database answers "what".
 */
export async function getViewer(): Promise<Viewer | null> {
  // No project configured yet. Returning null rather than throwing keeps
  // the shell usable while the database is being stood up — "not signed
  // in" is the truth, and an error boundary here would hide every screen.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return null;

  const supabase = await db();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  // One membership today, because seats were cut and one person owns one
  // workspace. maybeSingle() rather than single() so a user who exists in
  // Auth but has no membership yet reads as "signed in, no workspace"
  // instead of throwing — that is the state between creating the account
  // and running bootstrap_workspace().
  const { data } = await supabase
    .from("memberships")
    .select("role, display_name, card_layout, workspace_id, workspaces(name)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!data) return null;

  const row = data as unknown as {
    role: "owner" | "client";
    display_name: string | null;
    card_layout: string[] | null;
    workspace_id: string;
    workspaces: { name: string } | null;
  };

  return {
    userId: user.id,
    email: user.email ?? null,
    displayName: row.display_name,
    workspaceId: row.workspace_id,
    workspaceName: row.workspaces?.name ?? "Your studio",
    role: row.role,
    cardLayout: Array.isArray(row.card_layout) ? row.card_layout : [],
  };
}
