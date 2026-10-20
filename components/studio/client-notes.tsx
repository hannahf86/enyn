// Fresh from your clients
// The latest inbound note/file from a client.
import { FileText } from "lucide-react";
import { Panel } from "./panel";
import { clientNote } from "@/lib/studio/data";

export function ClientNotes() {
  return (
    <Panel title="Fresh from your clients" action="Files & notes">
      <div className="flex items-center gap-3 rounded-xl border border-studio-border bg-studio-panel-2 px-3 py-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-studio-elevated text-studio-muted">
          <FileText className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-studio-fg">{clientNote.file}</p>
          <p className="truncate text-xs text-studio-muted">
            {clientNote.from} · {clientNote.at}
          </p>
        </div>
      </div>
      <p className="mt-3 text-sm text-studio-fg">{clientNote.body}</p>
      <p className="mt-2 text-xs text-studio-muted">{clientNote.context}</p>
    </Panel>
  );
}
