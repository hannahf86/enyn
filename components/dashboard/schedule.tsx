import Link from "next/link";
import { Card } from "@/components/ui";
import { hours } from "@/lib/format";
import { isoDate } from "@/lib/dates";
import type { Day } from "@/lib/dashboard";

const WEEKDAY = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London", weekday: "short",
});

/**
 * The working week in five columns.
 *
 * Monday to Friday only. A weekend column on a card about what you are
 * doing is two sevenths of the space saying "nothing", and the calendar
 * has the full week for the times that is not true.
 */
export function ScheduleCard({ week, now }: { week: Day[]; now: Date }) {
  const busiest = Math.max(60, ...week.map((d) => d.plannedMins));

  return (
    <Card
      title="My schedule"
      action={<Link href="/calendar" className="text-body text-link">Schedule →</Link>}
    >
      <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {week.map((d) => {
          const today = d.date === isoDate(now);
          return (
            <li
              key={d.date}
              className={`rounded-xl border p-5 ${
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

              {/* How full the day is, against the fullest day this week.
                  A number as well as a bar: a bar alone says "more than
                  Tuesday" and nothing else. */}
              <span
                className="mt-2 block h-1 overflow-hidden rounded-full bg-border"
                aria-hidden
              >
                <span
                  className="block h-full rounded-full bg-link"
                  style={{ width: `${Math.min(100, (d.plannedMins / busiest) * 100)}%` }}
                />
              </span>
              <p className="mt-2 text-small text-muted">
                {d.plannedMins ? hours(d.plannedMins) : "nothing booked"}
              </p>

              <ul className="mt-4 space-y-2">
                {d.tasks.length === 0 ? (
                  <li className="text-small text-muted">—</li>
                ) : (
                  d.tasks.map((t) => (
                    <li key={t.id} className="flex items-start gap-2 text-body">
                      <span
                        aria-hidden
                        className="mt-1.5 size-1.5 shrink-0 rounded-full bg-control"
                      />
                      <span className="min-w-0">
                        <span className="block truncate">{t.title}</span>
                        {t.project ? (
                          <span className="block truncate text-small text-muted">
                            {t.project}
                          </span>
                        ) : null}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
