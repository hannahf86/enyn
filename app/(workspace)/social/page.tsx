import { Suspense } from "react";
import Link from "next/link";
import { Card, PageHeader, PrimaryButton } from "@/components/ui";
import { fortnight, postsOn, loadSocial, type Post } from "@/lib/social";
import { clockTime, dayLabel, isoDate, londonWeekday } from "@/lib/dates";

const WEEKDAY = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London", weekday: "short", day: "numeric",
});

export default function Page({
  searchParams,
}: { searchParams: Promise<{ on?: string }> }) {
  return (
    <>
      <PageHeader
        eyebrow="PLANNING"
        title="Social media plan"
        lede="What is going out, and when. Nothing here posts by itself."
        action={<PrimaryButton>+ New post</PrimaryButton>}
      />
      <Suspense fallback={<div className="h-80 animate-pulse rounded-xl border border-border bg-surface" />}>
        <PlanView search={searchParams} />
      </Suspense>
    </>
  );
}

const STATUS: Record<Post["status"], string> = {
  idea: "bg-subtle text-muted",
  draft: "bg-subtle text-muted",
  scheduled: "bg-subtle text-link",
  posted: "bg-subtle text-positive",
};

async function PlanView({ search }: { search: Promise<{ on?: string }> }) {
  const [{ on = "all" }, plan] = await Promise.all([search, loadSocial()]);

  const account = plan.accounts.find((a) => a.id === on);
  const posts = account ? plan.posts.filter((p) => p.accountId === account.id) : plan.posts;

  const now = new Date();
  const days = fortnight(now);
  const dated = posts.filter((p) => p.plannedFor);
  const backlog = posts.filter((p) => !p.plannedFor);
  const inFortnight = days.reduce((n, d) => n + postsOn(dated, d).length, 0);
  const emptyDays = days.filter((d) => postsOn(dated, d).length === 0).length;

  return (
    <>
      {/* A tab per platform, which is how you think about it: what is
          going out on LinkedIn is a different question from what is
          going out anywhere. */}
      <nav className="mb-6 flex flex-wrap gap-2" aria-label="Platform">
        <Tab href="/social" active={!account}>All</Tab>
        {plan.accounts.map((a) => (
          <Tab key={a.id} href={`/social?on=${a.id}`} active={account?.id === a.id}>
            {a.platform}
          </Tab>
        ))}
      </nav>

      <Card
        title={`The next fortnight${account ? ` · ${account.platform}` : ""}`}
        action={
          <span className="text-body text-muted">
            {inFortnight} planned · {emptyDays} empty {emptyDays === 1 ? "day" : "days"}
          </span>
        }
      >
        <ol className="grid grid-cols-7 gap-2">
          {days.map((d) => {
            const mine = postsOn(dated, d);
            const weekend = londonWeekday(d) > 5;
            const isToday = isoDate(d) === isoDate(now);

            return (
              <li
                key={d.toISOString()}
                className={`min-h-28 rounded-lg border p-2 ${
                  isToday ? "border-action" : "border-border"
                } ${weekend ? "bg-workspace" : "bg-subtle"}`}
              >
                {/* The weekday, not just the number: the fortnight
                    starts today rather than on a Monday, so without it
                    there is no telling which dim cells are the weekend. */}
                <p className={`text-small ${isToday ? "text-link" : "text-muted"}`}>
                  {isToday ? "Today" : WEEKDAY.format(d)}
                </p>
                {mine.length === 0 ? (
                  // Said out loud rather than left blank: an empty day
                  // is the thing this screen exists to show you.
                  <p className="mt-2 text-small text-muted opacity-60">—</p>
                ) : (
                  <ul className="mt-2 space-y-1.5">
                    {mine.map((p) => (
                      <li key={p.id} className="rounded bg-surface p-1.5">
                        <p className="truncate text-small text-muted">
                          {clockTime(new Date(p.plannedFor as string))} · {p.platform}
                        </p>
                        <p className="line-clamp-2 text-small">{p.title}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Coming up">
          {dated.length === 0 ? (
            <p className="py-6 text-center text-body text-muted">Nothing dated.</p>
          ) : (
            <ul>
              {dated.map((p) => (
                <li key={p.id} className="flex items-center gap-4 border-b border-border py-3.5 last:border-0">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-subhead">{p.title}</span>
                    <span className="block truncate text-body text-muted">
                      {p.platform} · {p.format} ·{" "}
                      {dayLabel(new Date(p.plannedFor as string), now)}
                      {p.project ? ` · ${p.project}` : ""}
                    </span>
                  </span>
                  <span className={`shrink-0 rounded-md px-2.5 py-1 text-small ${STATUS[p.status]}`}>
                    {p.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="Ideas"
          action={<span className="text-body text-muted">No date yet</span>}
        >
          {backlog.length === 0 ? (
            <p className="py-6 text-center text-body text-muted">
              Nothing waiting. A thin week has nothing to draw on.
            </p>
          ) : (
            <ul>
              {backlog.map((p) => (
                <li key={p.id} className="flex items-center gap-4 border-b border-border py-3.5 last:border-0">
                  <span className="min-w-0 flex-1 truncate text-body">{p.title}</span>
                  <span className="shrink-0 text-small text-muted">{p.platform}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <p className="mt-6 text-body text-muted">
        Enyn plans posts; it does not publish them. A scheduled post is a
        reminder to you, not an instruction to LinkedIn.
      </p>
    </>
  );
}

function Tab({
  href, active, children,
}: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`rounded-lg px-4 py-2 text-body ${
        active ? "bg-selected text-text" : "border border-border text-muted hover:text-text"
      }`}
    >
      {children}
    </Link>
  );
}
