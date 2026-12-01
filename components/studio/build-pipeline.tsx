// Build pipeline
// Active projects with a phase legend and progress bars coloured by phase.
import { Panel } from "./panel";
import type { ProjectView } from "@/lib/studio/queries";
import type { ProjectPhase } from "@/lib/supabase/database.types";

const phaseColor: Record<ProjectPhase, string> = {
  discovery: "#a4a2ae",
  design: "#8055ee",
  development: "#d5f86a",
  testing: "#6ea8fe",
  live: "#4ade80",
};

const phaseLabel: Record<ProjectPhase, string> = {
  discovery: "Discovery",
  design: "Design",
  development: "Development",
  testing: "Testing",
  live: "Live",
};

const legend: ProjectPhase[] = ["discovery", "design", "development", "testing", "live"];

export function BuildPipeline({ projects }: { projects: ProjectView[] }) {
  return (
    <Panel title="Build pipeline" action="All projects">
      <div className="mb-4 flex flex-wrap gap-x-4 gap-y-2">
        {legend.map((p) => (
          <span key={p} className="flex items-center gap-1.5 text-xs text-studio-muted">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: phaseColor[p] }}
            />
            {phaseLabel[p]}
          </span>
        ))}
      </div>
      {projects.length === 0 ? (
        <p className="py-4 text-center text-sm text-studio-muted">
          No active builds yet.
        </p>
      ) : (
        <ul className="space-y-4">
          {projects.map((p) => (
            <li key={p.id} className="flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-studio-fg">{p.name}</p>
                <p className="truncate text-xs text-studio-muted">{p.kind}</p>
              </div>
              <span className="hidden w-24 shrink-0 text-xs text-studio-muted sm:block">
                {phaseLabel[p.phase]}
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
      )}
    </Panel>
  );
}
