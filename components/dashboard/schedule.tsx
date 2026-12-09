import Link from "next/link";
import { Card } from "@/components/ui";
import { hours } from "@/lib/format";
import { isoDate } from "@/lib/dates";
import { loadRatio } from "@/lib/plan";
import type { Day } from "@/lib/dashboard";
import type { PlannableTask } from "@/lib/plan";

const WEEKDAY = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London", weekday: "short",
});

/**
 * The working week in five columns.
 *
 * Nothing is dragged here. A task lands on the day it is due, on a day
 * that does its kind of work, and moves to the next one that will take
 * it when that day is full. What the card adds is the two things that
 * make the moving honest: a day shows whether it can actually hold what
 * is on it, and a task that did not land where it was due says so.
 */
export function ScheduleCard(
  { week, now, unplaced }: { week: Day[]; now: Date; unplaced: PlannableTask[] },
) {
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
                  className={`block h-full rounded-full ${d.over ? "bg-amber" : "bg-link"}`}
                  style={{ width: `${loadRatio(d) * 100}%` }}
                />
              </span>

              <p className={`mt-2 text-small ${d.over ? "text-amber" : "text-muted"}`}>
                {d.capacityMins === 0
                  ? d.committedMins > 0
                    ? `${hours(d.committedMins)} on a day off`
                    : "not a working day"
                  : d.over
                    ? `${hours(-d.freeMins)} over`
                    : `${hours(d.committedMins)} of ${hours(d.capacityMins)}`}
              </p>

              <ul className="mt-4 flex-1 space-y-2">
                {d.placed.length === 0 ? (
                  <li className="text-small text-muted">—</li>
                ) : (
                  d.placed.map((t) => (
                    <li key={t.id} className="flex items-start gap-2 text-body">
                      <span
                        aria-hidden
                        className={`mt-1.5 size-1.5 shrink-0 rounded-full ${
                          t.late ? "bg-amber" : "bg-control"
                        }`}
                      />
                      <span className="min-w-0 flex-1">
                        {/* Two lines, not one with a stump on the end.
                            Five columns is narrow enough that "Build
                            responsive navig…" is most task titles. */}
                        <span className="block line-clamp-2">{t.title}</span>
                        <span className="block truncate text-small text-muted">
                          {/* A moved task says where it came from. The
                              planner is allowed to move work; it is not
                              allowed to do it quietly. */}
                          {t.late ? (
                            <span className="text-amber">
                              due {dayName(t.dueDate!)}
                            </span>
                          ) : t.booked ? (
                            "in the calendar"
                          ) : t.estimateMins ? (
                            hours(t.estimateMins)
                          ) : (
                            "no estimate"
                          )}
                          {t.project ? ` · ${t.project}` : ""}
                        </span>
                      </span>
                    </li>
                  ))
                )}
              </ul>

              {d.unestimated > 0 ? (
                <p className="mt-2 text-small text-muted">
                  {d.unestimated} without an estimate
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>

      {/* Counted and named rather than quietly dropped. A task the week
          cannot hold does not stop existing when it falls off the end
          of it. */}
      {unplaced.length > 0 ? (
        <div className="mt-5 border-t border-border pt-4">
          <p className="text-small text-amber">
            {unplaced.length === 1
              ? "1 task will not fit this week"
              : `${unplaced.length} tasks will not fit this week`}
          </p>
          <ul className="mt-2 space-y-1">
            {unplaced.map((t) => (
              <li key={t.id} className="truncate text-small text-muted">
                {t.title}
                {t.dueDate ? ` · due ${dayName(t.dueDate)}` : ""}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}

/** "Wed" — short, because it sits inside a line of other text. */
function dayName(iso: string): string {
  return WEEKDAY.format(new Date(`${iso}T12:00:00Z`));
}
