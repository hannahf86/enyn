import Link from "next/link";
import { Card } from "@/components/ui";
import { dayLabel } from "@/lib/dates";
import type { Thread } from "@/lib/dashboard";

export function MessagesCard({ threads, now }: { threads: Thread[]; now: Date }) {
  return (
    <Card
      title="Messages"
      action={<Link href="/inbox" className="text-body text-link">Full inbox →</Link>}
    >
      {threads.length === 0 ? (
        <p className="my-auto py-10 text-center text-body text-muted">No conversations.</p>
      ) : (
        <ul className="space-y-4">
          {threads.map((t) => (
            <li key={t.id}>
              <Link href={`/inbox?thread=${t.id}`} className="flex items-start gap-4">
                <Logo client={t.client} src={t.logo} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-body font-semibold">{t.client}</span>
                    <span className="shrink-0 text-small text-muted">
                      {dayLabel(new Date(t.at), now)}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-small text-muted">
                    {t.preview}
                  </span>
                </span>
                {t.unread > 0 ? (
                  <span className="mt-1 shrink-0 rounded-full bg-action px-2 py-0.5 text-small text-white">
                    {t.unread}
                    <span className="sr-only"> unread</span>
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/**
 * Their logo, or their initials.
 *
 * Most clients never send you a logo, and an empty grey square beside
 * every message is worse than two letters that at least tell them
 * apart.
 */
function Logo({ client, src }: { client: string; src: string | null }) {
  if (src) {
    return (
      // A forty-pixel avatar is not a candidate for next/image: it would
      // need every client's logo host allowlisted, and optimising it
      // saves nothing worth the configuration.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        className="size-10 shrink-0 rounded-lg border border-border object-cover"
      />
    );
  }
  const initials = client
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden
      className="grid size-10 shrink-0 place-items-center rounded-lg bg-subtle text-body text-muted"
    >
      {initials}
    </span>
  );
}
