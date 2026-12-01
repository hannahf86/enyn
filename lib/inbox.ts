import "server-only";
import { connection } from "next/server";
import { db } from "./supabase/server";
import { getViewer } from "./session";
import { demoInbox } from "./demo";

export type Message = {
  id: string;
  author: "owner" | "client";
  authorName: string | null;
  body: string;
  at: string;
  readByOwner: boolean;
};

export type Thread = {
  id: string;
  subject: string;
  client: { id: string; name: string };
  project: { id: string; name: string } | null;
  lastAt: string;
  unread: number;
  messages: Message[];
};

export async function loadInbox(): Promise<Thread[]> {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return demoInbox();

  const supabase = await db();
  const [threads, messages] = await Promise.all([
    supabase.from("conversations")
      .select("id, subject, last_message_at, clients(id, name), projects(id, name)")
      .is("closed_at", null)
      .order("last_message_at", { ascending: false }),
    supabase.from("messages")
      .select("id, conversation_id, author, author_name, body, created_at, read_by_owner_at")
      .order("created_at"),
  ]);

  /* eslint-disable @typescript-eslint/no-explicit-any */
  const all = (messages.data ?? []) as any[];

  return ((threads.data ?? []) as any[]).map((t): Thread => {
    const mine = all.filter((m) => m.conversation_id === t.id);
    return {
      id: t.id,
      subject: t.subject,
      client: { id: t.clients?.id ?? "", name: t.clients?.name ?? "—" },
      project: t.projects ? { id: t.projects.id, name: t.projects.name } : null,
      lastAt: t.last_message_at,
      // Only the other side's messages can be unread by you. Your own
      // are not news.
      unread: mine.filter((m) => m.author === "client" && !m.read_by_owner_at).length,
      messages: mine.map((m): Message => ({
        id: m.id, author: m.author, authorName: m.author_name,
        body: m.body, at: m.created_at, readByOwner: Boolean(m.read_by_owner_at),
      })),
    };
  });
  /* eslint-enable @typescript-eslint/no-explicit-any */
}

export async function unreadCount(): Promise<number> {
  const threads = await loadInbox();
  return threads.reduce((n, t) => n + t.unread, 0);
}
