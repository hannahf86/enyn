// Fresh from your clients
// The latest inbound note/file from a client, from the dashboard query.
import { FileText } from "lucide-react";
import { Panel } from "./panel";
import type { ClientNoteView } from "@/lib/studio/queries";

export function ClientNotes({ note }: { note: ClientNoteView | null }) {
  return (
    <Panel title="Fresh from your clients" action="Files & notes">
      {note === null ? (
        <p className="py-2 text-sm text-studio-muted">No new notes.</p>
      ) : (
        <>
          <div className="flex items-center gap-3 rounded-xl border border-studio-border bg-studio-panel-2 px-3 py-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-studio-elevated text-studio-muted">
              <FileText className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-studio-fg">{note.file}</p>
              <p className="truncate text-xs text-studio-muted">
                {note.from} · {note.at}
              </p>
            </div>
          </div>
          <p className="mt-3 text-sm text-studio-fg">{note.body}</p>
          {note.context ? (
            <p className="mt-2 text-xs text-studio-muted">{note.context}</p>
          ) : null}
        </>
      )}
    </Panel>
  );
}
