import {
  KIND_TOKENS, blocksOn, hourLabel, hourMarks, layoutDay, type Block,
} from "@/lib/calendar";
import { isoDate, londonParts } from "@/lib/dates";

const WEEKDAY = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London", weekday: "short",
});

export function WeekGrid({
  days, blocks, today,
}: { days: Date[]; blocks: Block[]; today: Date }) {
  const marks = hourMarks();
  const span = marks[marks.length - 1] - marks[0];

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface">
      <div className="min-w-[56rem]">
        {/* Day headings */}
        <div className="grid grid-cols-[4rem_repeat(7,1fr)] border-b border-border">
          <div />
          {days.map((d) => {
            const isToday = isoDate(d) === isoDate(today);
            return (
              <div
                key={d.toISOString()}
                className={`px-3 py-3 text-center ${isToday ? "bg-selected" : ""}`}
              >
                <p className="text-small uppercase tracking-wider text-muted">
                  {WEEKDAY.format(d)}
                </p>
                <p className={`text-subhead ${isToday ? "text-text" : "text-muted"}`}>
                  {londonParts(d).d}
                  {isToday ? <span className="sr-only"> (today)</span> : null}
                </p>
              </div>
            );
          })}
        </div>

        <div className="relative grid grid-cols-[4rem_repeat(7,1fr)]">
          {/* Hours down the side */}
          <div>
            {marks.slice(0, -1).map((m) => (
              <div key={m} className="h-16 border-b border-border pr-3 text-right">
                <span className="text-small text-muted">{hourLabel(m)}</span>
              </div>
            ))}
          </div>

          {days.map((d) => {
            const placed = layoutDay(blocksOn(blocks, d), d);
            return (
              <div key={d.toISOString()} className="relative border-l border-border">
                {marks.slice(0, -1).map((m) => (
                  <div key={m} className="h-16 border-b border-border" />
                ))}

                {placed.map((b) => {
                  const tone = KIND_TOKENS[b.kind] ?? KIND_TOKENS.admin;
                  const width = 100 / b.columns;
                  // Half an hour is two lines of space. Three lines of
                  // text in it gets clipped, and a clipped block is
                  // worse than a terse one.
                  const tight = b.minutes < 45;
                  return (
                    <article
                      key={b.id}
                      className="absolute overflow-hidden rounded-md bg-subtle px-2 py-1"
                      style={{
                        top: `${b.top}%`,
                        height: `${b.height}%`,
                        left: `calc(${b.column * width}% + 2px)`,
                        width: `calc(${width}% - 4px)`,
                      }}
                    >
                      <span
                        aria-hidden
                        className={`absolute inset-y-1 left-0 w-[3px] rounded-full ${tone.bar}`}
                      />
                      <div className="pl-2">
                        {tight ? (
                          <p className="truncate text-small">
                            <span className="text-muted">{b.fromLabel}</span>{" "}
                            {b.title}
                            {/* Still labelled, just not in ink. */}
                            <span className="sr-only"> — {tone.label}</span>
                          </p>
                        ) : (
                          <>
                            <p className="truncate text-small text-muted">
                              {b.fromLabel}–{b.toLabel}
                            </p>
                            <p className="truncate text-body">{b.title}</p>
                            {/* The kind in words, every time: two of
                                these colours are neighbours, and colour
                                alone is not a label. */}
                            <p className={`truncate text-small ${tone.text}`}>
                              {tone.label}
                              {b.project ? ` · ${b.project}` : ""}
                            </p>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            );
          })}

          {/* Only meaningful because every row is an hour tall. */}
          <span className="sr-only">
            Grid runs {hourLabel(marks[0])} to {hourLabel(marks[0] + span)}.
          </span>
        </div>
      </div>
    </div>
  );
}
