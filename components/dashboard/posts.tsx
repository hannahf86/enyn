import Link from "next/link";
import { Card } from "@/components/ui";
import { dayLabel, clockTime } from "@/lib/dates";
import type { PostLine } from "@/lib/dashboard";

/**
 * What is going out, by platform.
 *
 * The tabs are links rather than state: the dashboard is server
 * rendered, each one is a URL you can keep, and a tab that needs
 * JavaScript to show you four lines of text is a tab that has cost
 * more than it is worth.
 */
export function PostsCard({
  posts, platform, now,
}: { posts: PostLine[]; platform: string | null; now: Date }) {
  const platforms = [...new Set(posts.map((p) => p.platform))];
  const shown = platform ? posts.filter((p) => p.platform === platform) : posts;

  return (
    <Card
      title="Upcoming posts"
      action={<Link href="/social" className="text-body text-link">Content plan →</Link>}
    >
      {platforms.length > 1 ? (
        <nav className="mb-5 flex flex-wrap gap-2" aria-label="Platform">
          <Tab href="/dashboard" on={!platform}>All</Tab>
          {platforms.map((p) => (
            <Tab key={p} href={`/dashboard?on=${encodeURIComponent(p)}`} on={platform === p}>
              {p}
            </Tab>
          ))}
        </nav>
      ) : null}

      {shown.length === 0 ? (
        <p className="my-auto py-10 text-center text-body text-muted">
          Nothing planned. A gap, if you want one.
        </p>
      ) : (
        <ul className="space-y-5">
          {shown.slice(0, 4).map((p) => (
            <li key={p.id} className="flex gap-5 border-b border-border pb-5 last:border-0 last:pb-0">
              {/* Where the image will go. Said plainly rather than drawn
                  as a fake thumbnail: posts have no image field yet. */}
              <span
                aria-hidden
                className="grid size-20 shrink-0 place-items-center rounded-lg border border-dashed border-border text-small text-muted"
              >
                image
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h3 className="truncate text-subhead font-semibold">{p.title}</h3>
                  <span className="shrink-0 text-small text-muted">
                    {p.platform}
                    {p.when
                      ? ` · ${dayLabel(new Date(p.when), now)}, ${clockTime(new Date(p.when))}`
                      : ""}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-body text-muted">
                  {p.summary ?? "No summary yet."}
                </p>
                <p className="mt-2 text-small text-muted capitalize">{p.status}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Tab({
  href, on, children,
}: { href: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={on ? "page" : undefined}
      className={`rounded-lg px-3.5 py-1.5 text-body ${
        on ? "bg-selected text-text" : "border border-border text-muted hover:text-text"
      }`}
    >
      {children}
    </Link>
  );
}
