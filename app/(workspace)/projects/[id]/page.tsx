import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui";
import { StageTrack } from "@/components/stage-track";
import { loadProject } from "@/lib/projects";
import { money, hours } from "@/lib/format";
import { clockTime, dayLabel, daysSince } from "@/lib/dates";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "tasks", label: "Tasks" },
  { key: "time", label: "Time & schedule" },
  { key: "files", label: "Files & links" },
] as const;

export default function Page({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  // Both promises are passed down rather than awaited here. The id in
  // the URL is request data too, so awaiting it in the page body would
  // pull the whole route out of the prerendered shell — the same rule
  // that applies to cookies and the clock.
  return (
    <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-xl border border-border bg-surface" />}>
      <Detail params={params} tabPromise={searchParams} />
    </Suspense>
  );
}

async function Detail({
  params, tabPromise,
}: { params: Promise<{ id: string }>; tabPromise: Promise<{ tab?: string }> }) {
  const [{ id }, { tab = "overview" }] = await Promise.all([params, tabPromise]);
  const project = await loadProject(id);
  // Not found beats forbidden: somebody else's project is missing, not
  // refused. Row-level security has already made that the honest answer.
  if (!project) notFound();

  const now = new Date();
  const active = TABS.some((t) => t.key === tab) ? tab : "overview";

  return (
    <>
      <PageHeader
        eyebrow="PROJECT WORKSPACE"
        title={project.name}
        lede={[
          project.summary,
          project.due ? `Due ${dayLabel(new Date(`${project.due}T12:00:00Z`), now)}` : null,
        ].filter(Boolean).join(" · ")}
      />

      <div className="mb-8">
        <StageTrack stage={project.stage} milestones={project.milestones} />
      </div>

      <nav className="mb-8 flex gap-2 border-b border-border" aria-label="Project sections">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/projects/${project.id}?tab=${t.key}`}
            aria-current={t.key === active ? "page" : undefined}
            className={`-mb-px rounded-t-lg px-4 py-2.5 text-body ${
              t.key === active
                ? "border-b-2 border-action text-text"
                : "text-muted hover:text-text"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {active === "overview" ? (
            <>
              {project.notes.map((n) => (
                <Card key={n.id} title={n.title}>
                  <p className="text-body text-muted">
                    {n.metAt ? dayLabel(new Date(n.metAt), now) : "No date"}
                  </p>
                  {n.decisions ? (
                    <>
                      <h3 className="mt-5 text-small uppercase tracking-wider text-muted">Decisions</h3>
                      <p className="mt-2 whitespace-pre-line text-body">{n.decisions}</p>
                    </>
                  ) : null}
                  {n.nextSteps ? (
                    <>
                      <h3 className="mt-5 text-small uppercase tracking-wider text-muted">Next steps</h3>
                      <ul className="mt-2 space-y-1.5">
                        {n.nextSteps.split("\n").map((line) => (
                          <li key={line} className="flex items-start gap-3 text-body">
                            <span className="mt-0.5 size-4 shrink-0 rounded border border-control" aria-hidden />
                            {line}
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </Card>
              ))}
            </>
          ) : null}

          {active === "tasks" ? (
            <Card title="Tasks">
              {project.tasks.length === 0 ? (
                <p className="py-6 text-center text-body text-muted">No tasks on this one.</p>
              ) : (
                <ul>
                  {project.tasks.map((t) => (
                    <li key={t.id} className="flex items-center gap-4 border-b border-border py-3.5 last:border-0">
                      <span className="size-5 shrink-0 rounded border border-control" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-subhead">{t.title}</span>
                        <span className="block text-body text-muted">
                          {t.milestone ?? "No milestone"} · {t.status.replace("_", " ")}
                        </span>
                      </span>
                      {t.status === "blocked" && t.blockedAt ? (
                        <span className="shrink-0 rounded-md bg-amber-surface px-2.5 py-1 text-small text-amber">
                          waiting {daysSince(new Date(t.blockedAt), now)}d
                        </span>
                      ) : t.due ? (
                        <span className="shrink-0 rounded-md bg-subtle px-2.5 py-1 text-small text-muted">
                          {dayLabel(new Date(`${t.due}T12:00:00Z`), now)}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ) : null}

          {active === "time" ? (
            <>
              <Card title="This week">
                <p className="text-heading font-semibold">
                  {hours(project.time.weekLogged)} done of {hours(project.time.weekPlanned)} blocked out
                </p>
                <span className="mt-4 block h-1.5 overflow-hidden rounded-full bg-subtle">
                  <span
                    className="block h-full rounded-full bg-link"
                    style={{ width: `${project.time.weekPlanned
                      ? Math.min(100, (project.time.weekLogged / project.time.weekPlanned) * 100) : 0}%` }}
                  />
                </span>
                {project.time.blocks.length === 0 ? (
                  <p className="mt-5 text-body text-muted">Nothing blocked out this week.</p>
                ) : (
                  <ul className="mt-5 space-y-3">
                    {project.time.blocks.map((b) => (
                      <li key={b.id} className="flex items-baseline gap-4 text-body">
                        <span className="w-32 shrink-0 text-muted">
                          {dayLabel(new Date(b.from), now)}
                        </span>
                        <span className="w-28 shrink-0 text-muted">
                          {clockTime(new Date(b.from))}–{clockTime(new Date(b.to))}
                        </span>
                        <span className="min-w-0 flex-1 truncate">{b.title}</span>
                        <span className="shrink-0 rounded-md bg-subtle px-2.5 py-1 text-small text-muted">
                          {b.kind}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card title="Logged">
                {project.time.entries.length === 0 ? (
                  <p className="py-6 text-center text-body text-muted">
                    Nothing logged against this project yet.
                  </p>
                ) : (
                  <ul>
                    {project.time.entries.map((e) => (
                      <li key={e.id} className="flex items-center gap-4 border-b border-border py-3 last:border-0">
                        <span className="w-32 shrink-0 text-body text-muted">
                          {dayLabel(new Date(`${e.date}T12:00:00Z`), now)}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-body">{e.note ?? "—"}</span>
                        {/* Time you absorbed is still time you spent.
                            Recording it as zero would lose where the week
                            actually went. */}
                        {!e.billable ? (
                          <span className="shrink-0 text-small text-muted">not charged</span>
                        ) : null}
                        <span className="shrink-0 text-body">{hours(e.minutes)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-5 flex justify-between border-t border-border pt-4 text-body">
                  <span className="text-muted">All time</span>
                  <span>
                    {hours(project.time.totalLogged)} logged
                    {project.time.totalBillable !== project.time.totalLogged
                      ? `, ${hours(project.time.totalBillable)} chargeable`
                      : ""}
                  </span>
                </p>
              </Card>
            </>
          ) : null}

          {active === "files" ? (
            <Card title="Files & links">
              {project.files.length === 0 ? (
                <p className="py-6 text-center text-body text-muted">Nothing shared yet.</p>
              ) : (
                <ul className="space-y-3">
                  {project.files.map((f) => (
                    <li key={f.id} className="flex items-center gap-4 rounded-lg border border-border p-4">
                      <span className="shrink-0 rounded-md bg-subtle px-2.5 py-1 text-small text-muted">
                        {f.kind === "link" ? "↗" : "PDF"}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-subhead">{f.name}</span>
                        <span className="block truncate text-body text-muted">
                          {f.size ? `${(f.size / 1_048_576).toFixed(1)} MB · ` : ""}
                          {f.description ?? ""}
                        </span>
                      </span>
                      <span className="shrink-0 text-body text-link">
                        {f.kind === "link" ? "Open ↗" : "Download ↓"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ) : null}
        </div>

        <div className="space-y-6">
          <Card title="Your client">
            <p className="text-subhead">
              {project.client.contact ?? project.client.name}
            </p>
            <p className="mt-1 text-body text-muted">
              {project.client.contact ? project.client.name : project.client.company}
            </p>
            {project.client.email ? (
              <a href={`mailto:${project.client.email}`} className="mt-4 block text-body text-link">
                {project.client.email} ↗
              </a>
            ) : null}
            {project.client.timeZone ? (
              <p className="mt-4 text-body text-muted">
                {project.client.timeZone.split("/")[1]?.replace("_", " ")}
                {project.client.hours ? ` · ${project.client.hours}` : ""}
              </p>
            ) : null}
          </Card>

          <Card title="Money">
            <dl className="space-y-3">
              {[
                ["Fee", project.kind === "retainer"
                  ? `${money(project.fee ?? 0)} a month`
                  : money(project.fee ?? 0)],
                ["Invoiced", money(project.money.invoiced)],
                ["Paid", money(project.money.paid)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 text-body">
                  <dt className="text-muted">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
              {project.money.overdue > 0 ? (
                <div className="flex justify-between gap-4 border-t border-border pt-3 text-body">
                  <dt className="text-amber">Overdue</dt>
                  <dd className="text-amber">{money(project.money.overdue)}</dd>
                </div>
              ) : null}
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}
