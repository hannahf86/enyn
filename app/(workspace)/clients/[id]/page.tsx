import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui";
import { loadClient } from "@/lib/clients";
import { money } from "@/lib/format";
import { dayCount, monthLabel } from "@/lib/dates";

export default function Page({
  params,
}: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-xl border border-border bg-surface" />}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await loadClient(id);
  // Somebody else's client is missing, not refused.
  if (!client) notFound();


  return (
    <>
      <PageHeader
        eyebrow="CLIENT"
        title={client.name}
        lede={[client.company, client.contact].filter(Boolean).join(" · ")}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Projects">
            {client.projects.length === 0 ? (
              <p className="py-6 text-center text-body text-muted">
                Nothing live for them right now.
              </p>
            ) : (
              <ul>
                {client.projects.map((p) => (
                  <li key={p.id} className="border-b border-border py-3.5 last:border-0">
                    <Link href={`/projects/${p.id}`} className="flex items-center gap-4">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-subhead">{p.name}</span>
                        <span className="block text-body text-muted">
                          {p.stage ?? "—"} · {p.kind === "retainer" ? "retainer" : "project"}
                        </span>
                      </span>
                      {p.waiting > 0 ? (
                        <span className="shrink-0 rounded-md bg-amber-surface px-2.5 py-1 text-small text-amber">
                          {p.waiting} waiting on them
                        </span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {client.notes ? (
            <Card title="What to remember">
              {/* Your notes about working with them, not notes from a
                  meeting. The client never sees this. */}
              <p className="whitespace-pre-line text-body">{client.notes}</p>
            </Card>
          ) : null}
        </div>

        <div className="space-y-6">
          <Card title="Getting hold of them">
            {client.contact ? (
              <p className="text-subhead">{client.contact}</p>
            ) : null}
            {client.email ? (
              <a href={`mailto:${client.email}`} className="mt-3 block text-body text-link">
                {client.email}
              </a>
            ) : null}
            {client.phone ? (
              <a href={`tel:${client.phone.replace(/\s/g, "")}`} className="mt-1 block text-body text-link">
                {client.phone}
              </a>
            ) : null}
            {client.website ? (
              <a
                href={`https://${client.website}`}
                rel="noreferrer noopener"
                target="_blank"
                className="mt-1 block text-body text-link"
              >
                {client.website} ↗
              </a>
            ) : null}
            {client.timeZone ? (
              <p className="mt-4 text-body text-muted">
                {client.timeZone.split("/")[1]?.replace("_", " ")}
                {client.hours ? ` · ${client.hours} their time` : ""}
              </p>
            ) : null}
            <p className="mt-4 border-t border-border pt-4 text-body text-muted">
              A client since {monthLabel(new Date(client.since))}
              {client.lastMet
                ? `. Last spoke ${
                    client.lastMet.days === 0
                      ? "today"
                      : `${dayCount(client.lastMet.days)} ago`
                  }.`
                : "."}
            </p>
          </Card>

          <Card title="Money">
            <dl className="space-y-3 text-body">
              {[
                ["Billed", money(client.money.invoiced)],
                ["Paid", money(client.money.paid)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-muted">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
              {client.money.owed > 0 ? (
                <div className="flex justify-between gap-4 border-t border-border pt-3">
                  <dt className={client.money.overdue > 0 ? "text-amber" : "text-muted"}>
                    {client.money.overdue > 0 ? "Overdue" : "Outstanding"}
                  </dt>
                  <dd className={client.money.overdue > 0 ? "text-amber" : ""}>
                    {money(client.money.owed)}
                  </dd>
                </div>
              ) : null}
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}
