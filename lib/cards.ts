/**
 * Which cards exist on Today, and in what order you have put them.
 *
 * Pure — no React, no next/headers — so the page, the server action and
 * the tests can all import it. The portal this grew out of learnt that
 * the hard way: layout logic that could only run inside a page could
 * only be checked by looking at the page.
 */
export const CARDS = [
  { id: "focus", title: "Your day at a glance", span: "full" },
  { id: "due", title: "Work due this week", span: "wide" },
  { id: "day", title: "Your day", span: "narrow" },
  { id: "waiting", title: "Waiting on someone else", span: "wide" },
  { id: "owed", title: "You are owed", span: "narrow" },
  { id: "projects", title: "Active projects", span: "wide" },
  { id: "social", title: "Going out this week", span: "narrow" },
  { id: "money", title: "Finances", span: "narrow" },
] as const;

export type CardId = (typeof CARDS)[number]["id"];

export const DEFAULT_LAYOUT: CardId[] = CARDS.map((c) => c.id);

const KNOWN = new Set<string>(DEFAULT_LAYOUT);

/**
 * Turn whatever is stored against a person into a usable order.
 *
 * Three rules, and the third is the one that matters:
 *
 *   - anything unrecognised is dropped (a card we removed)
 *   - duplicates collapse (a bad write, or two tabs racing)
 *   - anything missing is appended (a card added after they last
 *     arranged theirs)
 *
 * Without the third, every card we ship from now on would be invisible
 * to everyone who has ever dragged one — which is a bug that looks
 * exactly like "the new feature doesn't work".
 */
export function parseLayout(saved: unknown): CardId[] {
  const seen = new Set<CardId>();
  const order: CardId[] = [];

  if (Array.isArray(saved)) {
    for (const value of saved) {
      if (typeof value !== "string" || !KNOWN.has(value)) continue;
      const id = value as CardId;
      if (seen.has(id)) continue;
      seen.add(id);
      order.push(id);
    }
  }

  for (const id of DEFAULT_LAYOUT) {
    if (!seen.has(id)) order.push(id);
  }

  return order;
}

/** Move one card to another's position, the way a drop reads. */
export function reorder(order: CardId[], from: CardId, to: CardId): CardId[] {
  const a = order.indexOf(from);
  const b = order.indexOf(to);
  if (a < 0 || b < 0 || a === b) return order;
  const next = [...order];
  next.splice(a, 1);
  next.splice(b, 0, from);
  return next;
}
