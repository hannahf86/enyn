// Over to you
// Client approvals waiting on the studio owner.
import { Panel } from "./panel";
import { approvals } from "@/lib/studio/data";

export function OverToYou() {
  return (
    <Panel title="Over to you" action="Approvals">
      <p className="mb-3 text-xs text-studio-muted">2 waiting · 1 queued · 4 approved</p>
      <ul className="space-y-3">
        {approvals.map((a) => (
          <li key={a.title}>
            <p className="text-sm text-studio-fg">{a.title}</p>
            <p className="flex items-center justify-between text-xs text-studio-muted">
              <span className="truncate">{a.client}</span>
              <span
                className={
                  a.state === "Waiting" ? "text-lime" : "text-grape-fg"
                }
              >
                {a.state}
              </span>
            </p>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
