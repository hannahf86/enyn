import { Suspense } from "react";
import Link from "next/link";
import { PageHeader, PrimaryButton, Card } from "@/components/ui";
import { loadProjects } from "@/lib/projects";
import { money, hours } from "@/lib/format";
import { dayLabel } from "@/lib/dates";

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="PROJECT WORKSPACE"
        title="Projects"
        lede="Good work, all in one place."
        action={<PrimaryButton>+ New project</PrimaryButton>}
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl border border-border bg-surface" />}>
        <ProjectList />
      </Suspense>
    </>
  );
}

async function ProjectList() {
  const projects = await loadProjects();
  const now = new Date();

  if (projects.length === 0) {
    return (
      <Card>
        <p className="py-8 text-center text-body text-muted">
          No projects yet. The first one is the hardest.
        </p>
      </Card>
    );
  }

  return (
    <ul className="space-y-4">
      {projects.map((p) => {
        const done = p.milestones.filter((m) => m.status === "complete").length;
        const pct = p.milestones.length ? (done / p.milestones.length) * 100 : 0;
        const waiting = p.tasks.filter((t) => t.status === "blocked").length;

        return (
          <li key={p.id}>
            <Link
              href={`/projects/${p.id}`}
              className="block rounded-xl border border-border bg-surface p-6 transition-colors hover:border-control"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <div>
                  <h2 className="text-heading font-semibold">{p.name}</h2>
                  <p className="mt-1 text-body text-muted">
                    {p.client.company ?? p.client.name}
                    {p.summary ? ` · ${p.summary}` : ""}
                    {p.due ? ` · due ${dayLabel(new Date(`${p.due}T12:00:00Z`), now)}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {p.kind === "retainer" ? (
                    <span className="rounded-md bg-subtle px-2.5 py-1 text-small text-muted">
                      Retainer · {p.retainerHours}h a month
                    </span>
                  ) : null}
                  {waiting > 0 ? (
                    <span className="rounded-md bg-amber-surface px-2.5 py-1 text-small text-amber">
                      {waiting} waiting
                    </span>
                  ) : null}
                  {p.money.overdue > 0 ? (
                    <span className="rounded-md bg-amber-surface px-2.5 py-1 text-small text-amber">
                      {money(p.money.overdue)} overdue
                    </span>
                  ) : null}
                  <span className="rounded-md bg-selected px-2.5 py-1 text-small capitalize">
                    {p.stage ?? "not started"}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-5">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-subtle">
                  <span className="block h-full rounded-full bg-link" style={{ width: `${pct}%` }} />
                </span>
                <span className="shrink-0 text-body text-muted">
                  {done} of {p.milestones.length} milestones
                </span>
                <span className="shrink-0 text-body text-muted">
                  {hours(p.time.totalLogged)} logged
                </span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
