// Make space for good work
// Week strip plus today's agenda from the dashboard query.
import { Panel } from "./panel";
import type { WeekDay, AgendaView } from "@/lib/studio/queries";

export function MakeSpace({
  week,
  agenda,
}: {
  week: WeekDay[];
  agenda: AgendaView[];
}) {
  const plannedMin = agenda.length; // count of items; minutes summed below
  return (
    <Panel title="Make space for good work" action="Calendar">
      <div className="mb-5 grid grid-cols-7 gap-1 text-center">
        {week.map((d) => (
          <div
            key={d.label}
            className={`rounded-lg py-2 ${
              d.today ? "bg-lime text-studio-bg" : "text-studio-muted"
            }`}
          >
            <div className="text-[10px]">{d.label}</div>
            <div className="text-sm font-semibold">{d.date}</div>
          </div>
        ))}
      </div>
      {agenda.length === 0 ? (
        <p className="py-4 text-center text-sm text-studio-muted">
          No sessions scheduled.
        </p>
      ) : (
        <ul className="space-y-3">
          {agenda.map((a) => (
            <li key={a.id} className="flex gap-3">
              <span className="w-11 shrink-0 pt-0.5 text-xs text-studio-muted">
                {a.time}
              </span>
              <div className="min-w-0 flex-1 border-l border-studio-border pl-3">
                <p className="flex items-center gap-2 text-sm text-studio-fg">
                  {a.title}
                  {a.confirmed ? (
                    <span className="rounded bg-grape-soft px-1.5 py-0.5 text-[10px] text-grape-fg">
                      confirmed
                    </span>
                  ) : null}
                </p>
                <p className="text-xs text-studio-muted">{a.meta}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {agenda.length > 0 ? (
        <p className="mt-4 text-xs text-studio-muted">
          {plannedMin} session{plannedMin === 1 ? "" : "s"} today · Room to focus
          between calls
        </p>
      ) : null}
    </Panel>
  );
}
