// Studio metric cards
// The "at a glance" row: four headline numbers from the dashboard query. Labels
// and copy are static; values come from the database.
import { ArrowUpRight } from "lucide-react";
import type { MetricData } from "@/lib/studio/queries";

const toneClass: Record<string, string> = {
  lime: "bg-lime text-studio-bg",
  grape: "bg-grape text-white",
  plain: "border border-studio-border bg-studio-panel text-studio-fg",
};

export function MetricCards({ data }: { data: MetricData }) {
  const cards = [
    { label: "Overdue tasks", value: data.overdueTasks, hint: "A little focus goes a long way", tone: "lime" },
    { label: "Active builds", value: data.activeBuilds, hint: "In progress across your studio", tone: "grape" },
    { label: "Clients", value: data.clients, hint: "Good people, great projects", tone: "plain" },
    { label: "Live sites", value: data.liveSites, hint: "Launched and looked after", tone: "plain" },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((m) => (
        <div key={m.label} className={`rounded-2xl p-5 ${toneClass[m.tone]}`}>
          <div className="flex items-start justify-between">
            <span className="text-4xl font-semibold tracking-tight">{m.value}</span>
            <ArrowUpRight className="h-4 w-4 opacity-50" />
          </div>
          <p className="mt-3 text-sm font-semibold">{m.label}</p>
          <p
            className={`mt-0.5 text-xs ${
              m.tone === "plain" ? "text-studio-muted" : "opacity-80"
            }`}
          >
            {m.hint}
          </p>
        </div>
      ))}
    </div>
  );
}
