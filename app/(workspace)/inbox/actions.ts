"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase/server";
import { text } from "@/lib/forms";

export type Sent = { ok: boolean; message: string };

/**
 * Reply to a client.
 *
 * The author side is set here, from the fact that this route is the
 * owner's. It is never read from the form: a reply that could claim to
 * be from the client would make the whole thread worthless as a record
 * of who said what.
 */
export async function reply(_prev: Sent | null, form: FormData): Promise<Sent> {
  const body = text(form.get("body"), 4000);
  const conversation = text(form.get("conversation"), 64);
  if (!body) return { ok: false, message: "Nothing to send." };

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return { ok: false, message: "No database yet, so nothing was sent." };
  }

  const supabase = await db();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Not signed in." };

  // The conversation id is checked by being written: row-level security
  // refuses a conversation that is not this workspace's, and the
  // composite key refuses one that belongs to another. Nothing here has
  // to trust the hidden field.
  const { error } = await supabase.from("messages").insert({
    conversation_id: conversation,
    author: "owner",
    author_name: null,
    body,
    read_by_owner_at: new Date().toISOString(),
  });
  if (error) return { ok: false, message: error.message };

  await supabase.from("conversations")
    .update({ last_message_at: new Date().toISOString() })
    .eq("id", conversation);

  revalidatePath("/inbox");
  return { ok: true, message: "Sent." };
}

/**
 * Mark everything in a thread as read by you.
 *
 * A button rather than something that happens when the page renders:
 * a Server Component may not write during render, and marking on open
 * would also lie about the one you clicked past by accident.
 */
export async function markRead(form: FormData): Promise<void> {
  const conversation = text(form.get("conversation"), 64);
  if (!conversation) return;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return;
  const supabase = await db();
  await supabase.from("messages")
    .update({ read_by_owner_at: new Date().toISOString() })
    .eq("conversation_id", conversation)
    .is("read_by_owner_at", null);
  revalidatePath("/inbox");
}
