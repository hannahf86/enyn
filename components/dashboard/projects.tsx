import Link from "next/link";
import { Card } from "@/components/ui";
import { dayCount } from "@/lib/dates";
import type { ProjectLine } from "@/lib/dashboard";

export function ProjectsCard({ projects }: { projects: ProjectLine[] }) {
  return (
    <Card
      title="Projects"
      action={<Link href="/projects" className="text-body text-link">View all →</Link>}
    >
      {projects.length === 0 ? (
        <p className="my-auto py-10 text-center text-body text-muted">
          No live projects.
        </p>
      ) : (
        <ul className="space-y-6">
          {projects.map((p) => (
            <li key={p.id} className="border-b border-border pb-6 last:border-0 last:pb-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <Link href={`/projects/${p.id}`} className="text-subhead font-semibold">
                  {p.client}
                </Link>
                {p.stage ? (
                  <span className="rounded-md bg-subtle px-2.5 py-1 text-small text-muted">
                    {p.stage}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-body text-muted">{p.name}</p>

              {/* The thing you cannot do anything about, which is why it
                  sits on the project rather than in a list of its own. */}
              {p.waitingOn.length > 0 ? (
                <ul className="mt-4 space-y-2">
                  {p.waitingOn.map((t) => (
                    <li key={t.id} className="flex items-center gap-3 text-body">
                      <span className="rounded-md bg-amber-surface px-2 py-0.5 text-small text-amber">
                        waiting
                      </span>
                      <span className="min-w-0 flex-1 truncate">{t.title}</span>
                      <span className="shrink-0 text-small text-muted">
                        {dayCount(t.days)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
