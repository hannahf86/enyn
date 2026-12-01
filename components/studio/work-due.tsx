// Work due this week
// Task list panel with static filter tabs; tasks come from the dashboard query.
import { Panel } from "./panel";
import type { TaskView } from "@/lib/studio/queries";

const tabs = ["All work", "To do", "In progress"];

export function WorkDue({ tasks }: { tasks: TaskView[] }) {
  return (
    <Panel title="Work due this week" action="Open planner">
      <div className="mb-2 flex gap-2">
        {tabs.map((t, i) => (
          <span
            key={t}
            className={`rounded-full px-3 py-1 text-xs ${
              i === 0 ? "bg-studio-elevated text-studio-fg" : "text-studio-muted"
            }`}
          >
            {t}
          </span>
        ))}
      </div>
      {tasks.length === 0 ? (
        <p className="py-6 text-center text-sm text-studio-muted">
          Nothing due — enjoy the clear run.
        </p>
      ) : (
        <ul className="divide-y divide-studio-border">
          {tasks.map((t) => (
            <li key={t.id} className="flex items-center gap-3 py-3">
              <span className="h-4 w-4 shrink-0 rounded border border-studio-muted/50" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-studio-fg">{t.title}</p>
                <p className="truncate text-xs text-studio-muted">{t.client}</p>
              </div>
              <span
                className={`shrink-0 text-xs ${
                  t.overdue ? "text-red-400" : "text-studio-muted"
                }`}
              >
                {t.overdue ? "Overdue · " : ""}
                {t.due}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
