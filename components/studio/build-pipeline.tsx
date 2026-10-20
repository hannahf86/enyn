// Build pipeline
// Active projects with a phase legend and per-project progress bars, coloured
// by the project's current phase.
import { Panel } from "./panel";
import { pipeline, type Project } from "@/lib/studio/data";

const phaseColor: Record<Project["phase"], string> = {
  Discovery: "#a4a2ae",
  Design: "#8055ee",
  Development: "#d5f86a",
  Testing: "#6ea8fe",
  Live: "#4ade80",
};

const phases: Project["phase"][] = [
  "Discovery",
  "Design",
  "Development",
  "Testing",
  "Live",
];

export function BuildPipeline() {
  return (
    <Panel title="Build pipeline" action="All projects">
      <div className="mb-4 flex flex-wrap gap-x-4 gap-y-2">
        {phases.map((p) => (
          <span key={p} className="flex items-center gap-1.5 text-xs text-studio-muted">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: phaseColor[p] }}
            />
            {p}
          </span>
        ))}
      </div>
      <ul className="space-y-4">
        {pipeline.map((p) => (
          <li key={p.name} className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-studio-fg">{p.name}</p>
              <p className="truncate text-xs text-studio-muted">{p.kind}</p>
            </div>
            <span className="hidden w-24 shrink-0 text-xs text-studio-muted sm:block">
              {p.phase}
            </span>
            <div className="w-28 shrink-0">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-studio-elevated">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${p.progress}%`,
                    backgroundColor: phaseColor[p.phase],
                  }}
                />
              </div>
            </div>
            <span className="w-9 shrink-0 text-right text-xs text-studio-muted">
              {p.progress}%
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
