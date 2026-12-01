// Over to you
// Client approvals waiting on the studio owner, from the dashboard query.
import { Panel } from "./panel";
import type { ApprovalView } from "@/lib/studio/queries";
import type { ApprovalState } from "@/lib/supabase/database.types";

const stateLabel: Record<ApprovalState, string> = {
  waiting: "Waiting",
  queued: "Queued",
  approved: "Approved",
};

export function OverToYou({ approvals }: { approvals: ApprovalView[] }) {
  const waiting = approvals.filter((a) => a.state === "waiting").length;
  const queued = approvals.filter((a) => a.state === "queued").length;

  return (
    <Panel title="Over to you" action="Approvals">
      <p className="mb-3 text-xs text-studio-muted">
        {waiting} waiting · {queued} queued
      </p>
      {approvals.length === 0 ? (
        <p className="py-2 text-sm text-studio-muted">Nothing waiting on you.</p>
      ) : (
        <ul className="space-y-3">
          {approvals.map((a) => (
            <li key={a.id}>
              <p className="text-sm text-studio-fg">{a.title}</p>
              <p className="flex items-center justify-between text-xs text-studio-muted">
                <span className="truncate">{a.client}</span>
                <span className={a.state === "waiting" ? "text-lime" : "text-grape-fg"}>
                  {stateLabel[a.state]}
                </span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
