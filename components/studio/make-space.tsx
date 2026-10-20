// Make space for good work
// Week strip plus the day's agenda, with the current day highlighted.
import { Panel } from "./panel";
import { weekDays, agenda } from "@/lib/studio/data";

export function MakeSpace() {
  return (
    <Panel title="Make space for good work" action="Calendar">
      <div className="mb-5 grid grid-cols-7 gap-1 text-center">
        {weekDays.map((d) => (
          <div
            key={d.date}
            className={`rounded-lg py-2 ${
              d.today ? "bg-lime text-studio-bg" : "text-studio-muted"
            }`}
          >
            <div className="text-[10px]">{d.label}</div>
            <div className="text-sm font-semibold">{d.date}</div>
          </div>
        ))}
      </div>
      <ul className="space-y-3">
        {agenda.map((a) => (
          <li key={a.title} className="flex gap-3">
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
      <p className="mt-4 text-xs text-studio-muted">
        3 hours planned · Room to focus between calls
      </p>
    </Panel>
  );
}
