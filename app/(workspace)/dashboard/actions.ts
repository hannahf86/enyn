"use server";

import { db } from "@/lib/supabase/server";
import { parseLayout, type CardId } from "@/lib/cards";

/**
 * Remember where you put the cards.
 *
 * The incoming order is run through parseLayout before it is stored, so
 * a hand-rolled POST cannot write junk — or a megabyte of it — into the
 * row. The form is never the boundary; neither is the drag.
 *
 * Which row is updated comes from the session, never the request. There
 * is no user id in the arguments and there never should be.
 */
export async function saveLayout(order: CardId[]) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return;

  const supabase = await db();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("memberships")
    .update({ card_layout: parseLayout(order) })
    .eq("user_id", user.id);
}
