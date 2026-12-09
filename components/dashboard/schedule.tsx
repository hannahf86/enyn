import Link from "next/link";
import { Card } from "@/components/ui";
import { hours } from "@/lib/format";
import { isoDate } from "@/lib/dates";
import { loadRatio } from "@/lib/plan";
import type { Day } from "@/lib/dashboard";

const WEEKDAY = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London", weekday: "short",
});

/**
 * The working week in five columns.
 *
 * Tasks are not placed here, they land here: a task appears on the day
 * it is due, and the only arranging is the order it would be done in.
 * What the card adds is whether that day can actually hold it — your
 * hours, minus your breaks, minus what the calendar already has.
 */
export function ScheduleCard({ week, now }: { week: Day[]; now: Date }) {
  return (
    <Card
      title="My schedule"
      action={<Link href="/calendar" className="text-body text-link">Schedule →</Link>}
    >
      <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {week.map((d) => {
          const today = d.date === isoDate(now);
          const p = d.plan;

          return (
            <li
              key={d.date}
              className={`flex flex-col rounded-xl border p-5 ${
                today ? "border-action bg-selected" : "border-border bg-subtle"
              }`}
            >
              <p className="text-small uppercase tracking-wider text-muted">
                {WEEKDAY.format(new Date(`${d.date}T12:00:00Z`))}
                {today ? <span className="sr-only"> (today)</span> : null}
              </p>

              <p className="mt-3 text-body font-semibold">
                {d.focus ?? <span className="font-normal text-muted">Open</span>}
              </p>

              {/* How full against how long the day is. Over is its own
                  colour and its own words — a bar that simply stops at
                  the end makes a 9-hour day look like a 7-hour one. */}
              <span className="mt-2 block h-1 overflow-hidden rounded-full bg-border" aria-hidden>
                <span
                  className={`block h-full rounded-full ${p.over ? "bg-amber" : "bg-link"}`}
                  style={{ width: `${loadRatio(p) * 100}%` }}
                />
              </span>

              <p className={`mt-2 text-small ${p.over ? "text-amber" : "text-muted"}`}>
                {p.capacityMins === 0
                  ? p.committedMins > 0
                    ? `${hours(p.committedMins)} on a day off`
                    : "not a working day"
                  : p.over
                    ? `${hours(-p.freeMins)} over`
                    : `${hours(p.committedMins)} of ${hours(p.capacityMins)}`}
              </p>

              <ul className="mt-4 flex-1 space-y-2">
                {p.placed.length === 0 ? (
                  <li className="text-small text-muted">—</li>
                ) : (
                  p.placed.map((t) => (
                    <li key={t.id} className="flex items-start gap-2 text-body">
                      <span
                        aria-hidden
                        className="mt-1.5 size-1.5 shrink-0 rounded-full bg-control"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{t.title}</span>
                        <span className="block truncate text-small text-muted">
                          {t.estimateMins
                            ? hours(t.estimateMins)
                            : "no estimate"}
                          {t.project ? ` · ${t.project}` : ""}
                        </span>
                      </span>
                    </li>
                  ))
                )}
              </ul>

              {/* Counted and named rather than quietly dropped. The
                  sixth task does not stop existing when it falls off
                  the bottom of the card. */}
              {p.overflow.length > 0 ? (
                <p className="mt-3 border-t border-border pt-3 text-small text-amber">
                  {p.overflow.length} more due, no room
                </p>
              ) : null}

              {p.unestimated > 0 ? (
                <p className="mt-2 text-small text-muted">
                  {p.unestimated} without an estimate
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
