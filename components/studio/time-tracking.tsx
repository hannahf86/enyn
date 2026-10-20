// Keep good things going
// Time used against budget per retainer, with a simple usage bar.
import { Panel } from "./panel";
import { timeEntries } from "@/lib/studio/data";

export function TimeTracking() {
  return (
    <Panel title="Keep good things going" action="View time entries">
      <p className="mb-3 text-xs text-studio-muted">October invoiced · 56h remaining</p>
      <ul className="space-y-3">
        {timeEntries.map((t) => (
          <li key={t.client}>
            <div className="flex items-center justify-between text-sm">
              <span className="truncate text-studio-fg">{t.client}</span>
              <span className="text-xs text-studio-muted">
                {t.used}h / {t.budget}h
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-studio-elevated">
              <div
                className="h-full rounded-full bg-lime"
                style={{ width: `${(t.used / t.budget) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
