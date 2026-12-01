import { STAGES, type Milestone, type StageKey } from "@/lib/projects";

/**
 * The four stages across the top, with the milestones inside them.
 *
 * The stages are fixed and the milestones are not: that is the whole
 * shape of the thing. Someone looking at this should be able to answer
 * "where are we" in one glance and "what is left" in two.
 */
export function StageTrack({
  stage, milestones,
}: { stage: StageKey | null; milestones: Milestone[] }) {
  const reached = STAGES.findIndex((s) => s.key === stage);

  return (
    <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {STAGES.map((s, i) => {
        const mine = milestones.filter((m) => m.stage === s.key);
        const done = mine.filter((m) => m.status === "complete").length;
        const here = i === reached;
        const past = reached >= 0 && i < reached;

        return (
          <li
            key={s.key}
            aria-current={here ? "step" : undefined}
            className={`rounded-xl border p-5 ${
              here ? "border-action bg-selected" : "border-border bg-surface"
            }`}
          >
            <div className="flex items-baseline justify-between gap-3">
              <h3 className={`text-subhead font-semibold ${past ? "text-muted" : ""}`}>
                {s.name}
              </h3>
              <span className="text-small text-muted">
                {mine.length ? `${done}/${mine.length}` : "—"}
              </span>
            </div>

            {/* The stage you are in is said in words as well as colour. */}
            {here ? <p className="mt-1 text-small text-link">Current stage</p> : null}

            <ul className="mt-3 space-y-2">
              {mine.length === 0 ? (
                <li className="text-body text-muted">Nothing planned here yet.</li>
              ) : (
                mine.map((m) => (
                  <li key={m.id} className="flex items-start gap-2 text-body">
                    <span
                      aria-hidden
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${
                        m.status === "complete" ? "bg-link"
                        : m.status === "in_progress" ? "bg-action"
                        : "bg-control"
                      }`}
                    />
                    <span className={m.status === "complete" ? "text-muted line-through" : ""}>
                      {m.name}
                      <span className="sr-only">
                        {" — "}
                        {m.status === "complete" ? "complete"
                          : m.status === "in_progress" ? "in progress" : "not started"}
                      </span>
                    </span>
                  </li>
                ))
              )}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}
