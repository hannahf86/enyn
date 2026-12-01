import { Suspense } from "react";
import Link from "next/link";
import { Card, PageHeader, PrimaryButton } from "@/components/ui";
import { loadClients } from "@/lib/clients";
import { money } from "@/lib/format";

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="YOUR PEOPLE"
        title="Clients"
        lede="Everyone you work with."
        action={<PrimaryButton>+ New client</PrimaryButton>}
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl border border-border bg-surface" />}>
        <ClientList />
      </Suspense>
    </>
  );
}

async function ClientList() {
  const clients = await loadClients();
  const live = clients.filter((c) => !c.archived);
  const archived = clients.filter((c) => c.archived);

  if (clients.length === 0) {
    return (
      <Card>
        <p className="py-8 text-center text-body text-muted">
          Nobody yet. A client is the only thing here you cannot invent.
        </p>
      </Card>
    );
  }

  return (
    <>
      <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {live.map((c) => (
          <li key={c.id}>
            <Link
              href={`/clients/${c.id}`}
              className="block h-full rounded-xl border border-border bg-surface p-6 transition-colors hover:border-control"
            >
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="truncate text-heading font-semibold">{c.name}</h2>
                {c.money.overdue > 0 ? (
                  <span className="shrink-0 rounded-md bg-amber-surface px-2.5 py-1 text-small text-amber">
                    {money(c.money.overdue)} overdue
                  </span>
                ) : null}
              </div>
              <p className="mt-1 truncate text-body text-muted">
                {[c.contact, c.timeZone?.split("/")[1]?.replace("_", " ")]
                  .filter(Boolean)
                  .join(" · ")}
              </p>

              <ul className="mt-5 space-y-1.5">
                {c.projects.length === 0 ? (
                  <li className="text-body text-muted">No live projects.</li>
                ) : (
                  c.projects.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 text-body">
                      <span className="truncate">{p.name}</span>
                      <span className="shrink-0 text-muted">{p.stage ?? "—"}</span>
                      {p.waiting > 0 ? (
                        <span className="shrink-0 text-small text-amber">
                          {p.waiting} waiting
                        </span>
                      ) : null}
                    </li>
                  ))
                )}
              </ul>

              <dl className="mt-5 flex gap-6 border-t border-border pt-4 text-body">
                <div>
                  <dt className="text-small text-muted">Billed</dt>
                  <dd>{money(c.money.invoiced)}</dd>
                </div>
                <div>
                  <dt className="text-small text-muted">Paid</dt>
                  <dd>{money(c.money.paid)}</dd>
                </div>
                {c.lastMet ? (
                  <div className="ml-auto text-right">
                    <dt className="text-small text-muted">Last spoke</dt>
                    <dd>
                      {c.lastMet.days === 0 ? "today" : `${c.lastMet.days}d ago`}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </Link>
          </li>
        ))}
      </ul>

      {/* Archived rather than deleted, so "what did I do for them in
          June" stays answerable after they stop being a client. */}
      {archived.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-small uppercase tracking-wider text-muted">
            Archived
          </h2>
          <ul className="mt-3 space-y-2">
            {archived.map((c) => (
              <li key={c.id}>
                <Link href={`/clients/${c.id}`} className="text-body text-muted hover:text-text">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
