import { unreadCount } from "@/lib/inbox";

/**
 * The number on the Inbox item.
 *
 * Its own server component inside its own boundary, so counting
 * messages never holds up the nav — the links are in the shell and
 * this arrives after.
 */
export async function Unread() {
  const n = await unreadCount();
  if (n === 0) return null;

  return (
    <span className="rounded-full bg-action px-2 py-0.5 text-small text-white">
      {n}
      <span className="sr-only"> unread</span>
    </span>
  );
}
