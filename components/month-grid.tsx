import { KIND_TOKENS, blocksOn, type Block } from "@/lib/calendar";
import { clockTime, isoDate, londonParts } from "@/lib/dates";

export function MonthGrid({
  days, blocks, today, month,
}: { days: Date[]; blocks: Block[]; today: Date; month: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="grid grid-cols-7 border-b border-border">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <div key={d} className="px-3 py-3 text-small uppercase tracking-wider text-muted">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((d) => {
          const mine = blocksOn(blocks, d);
          const isToday = isoDate(d) === isoDate(today);
          // Days from the months either side are shown, but quietly.
          const outside = londonParts(d).m !== month;

          return (
            <div
              key={d.toISOString()}
              className={`min-h-28 border-t border-l border-border p-2 first:border-l-0 ${
                outside ? "opacity-40" : ""
              }`}
            >
              <p className={`text-body ${isToday ? "font-semibold text-link" : "text-muted"}`}>
                {londonParts(d).d}
                {isToday ? <span className="sr-only"> (today)</span> : null}
              </p>
              <ul className="mt-1 space-y-1">
                {mine.slice(0, 3).map((b) => {
                  const tone = KIND_TOKENS[b.kind] ?? KIND_TOKENS.admin;
                  return (
                    <li key={b.id} className="flex items-center gap-1.5 truncate text-small">
                      <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${tone.bar}`} />
                      <span className="truncate">
                        <span className="text-muted">{clockTime(new Date(b.from))}</span>{" "}
                        {b.title}
                      </span>
                      <span className="sr-only"> — {tone.label}</span>
                    </li>
                  );
                })}
                {mine.length > 3 ? (
                  <li className="text-small text-muted">+{mine.length - 3} more</li>
                ) : null}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
