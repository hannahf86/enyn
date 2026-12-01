// Keep good things going
// Time used against budget per retainer, from the dashboard query.
import { Panel } from "./panel";
import type { TimeView } from "@/lib/studio/queries";

// Minutes -> a compact hours label (e.g. 360 -> "6", 90 -> "1.5").
function hours(min: number): string {
  const h = min / 60;
  return Number.isInteger(h) ? String(h) : h.toFixed(1);
}

export function TimeTracking({ entries }: { entries: TimeView[] }) {
  const remainingMin = entries.reduce(
    (sum, e) => sum + Math.max(0, e.budgetMin - e.usedMin),
    0,
  );

  return (
    <Panel title="Keep good things going" action="View time entries">
      <p className="mb-3 text-xs text-studio-muted">
        Retainers · {hours(remainingMin)}h remaining
      </p>
      {entries.length === 0 ? (
        <p className="py-2 text-sm text-studio-muted">No retainers tracked.</p>
      ) : (
        <ul className="space-y-3">
          {entries.map((t) => (
            <li key={t.id}>
              <div className="flex items-center justify-between text-sm">
                <span className="truncate text-studio-fg">{t.client}</span>
                <span className="text-xs text-studio-muted">
                  {hours(t.usedMin)}h / {hours(t.budgetMin)}h
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-studio-elevated">
                <div
                  className="h-full rounded-full bg-lime"
                  style={{
                    width: `${Math.min(100, (t.usedMin / t.budgetMin) * 100)}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
