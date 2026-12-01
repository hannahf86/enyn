import { Suspense } from "react";
import { Card, PageHeader, PrimaryButton } from "@/components/ui";
import { CashFlow } from "@/components/cash-flow";
import { loadFinances, type InvoiceRow } from "@/lib/finances";
import { money } from "@/lib/format";
import { dayLabel } from "@/lib/dates";

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="YOUR MONEY"
        title="Finances"
        lede="A clear view of your business."
        action={<PrimaryButton>+ New invoice</PrimaryButton>}
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl border border-border bg-surface" />}>
        <Money />
      </Suspense>
    </>
  );
}

const STATUS: Record<InvoiceRow["status"], { label: string; tone: string }> = {
  draft: { label: "Draft", tone: "bg-subtle text-muted" },
  sent: { label: "Sent", tone: "bg-subtle text-link" },
  paid: { label: "Paid", tone: "bg-subtle text-positive" },
  written_off: { label: "Written off", tone: "bg-subtle text-muted" },
};

async function Money() {
  const f = await loadFinances();
  const now = new Date();
  const net = f.income - f.outgoings;
  // On what you have actually been paid, not what you have billed. Tax
  // on an invoice nobody has paid is a number that makes you feel poorer
  // than you are and does not help you set anything aside.
  const setAside = (f.income * f.taxPct) / 100;

  return (
    <>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Income" value={money(f.income, f.currency)} note="Received this month" />
        <Tile label="Outgoings" value={money(f.outgoings, f.currency)} note="Tools, services, expenses" />
        <Tile label="Net" value={money(net, f.currency)} note="Income minus outgoings" tone="text-positive" />
        <Tile
          label="Set aside for tax"
          value={money(setAside, f.currency)}
          note={`${f.taxPct}% of what you were paid`}
          tone="text-amber"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title={`Cash flow · ${f.monthLabel}`}>
            <CashFlow weeks={f.weeks} currency={f.currency} />
          </Card>

          <Card title="Invoices">
            <table className="w-full text-body">
              <thead>
                <tr className="text-left text-small uppercase tracking-wider text-muted">
                  <th scope="col" className="pb-3 font-normal">Invoice</th>
                  <th scope="col" className="pb-3 font-normal">Client</th>
                  <th scope="col" className="pb-3 text-right font-normal">Amount</th>
                  <th scope="col" className="pb-3 pl-6 font-normal">Status</th>
                </tr>
              </thead>
              <tbody>
                {f.invoices.map((i) => (
                  <tr key={i.id} className="border-t border-border">
                    <th scope="row" className="py-3 text-left font-normal">{i.number}</th>
                    <td className="py-3 text-muted">{i.client}</td>
                    <td className="py-3 text-right">{money(i.amount, f.currency)}</td>
                    <td className="py-3 pl-6">
                      <span className={`rounded-md px-2.5 py-1 text-small ${STATUS[i.status].tone}`}>
                        {STATUS[i.status].label}
                      </span>
                      {i.late > 0 ? (
                        <span className="ml-2 rounded-md bg-amber-surface px-2.5 py-1 text-small text-amber">
                          {i.late} days late
                          {i.chases > 0 ? `, chased ${i.chases}×` : ""}
                        </span>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <Card title="Quotes" action={<span className="text-body text-muted">Work you might get</span>}>
            {f.quotes.length === 0 ? (
              <p className="py-6 text-center text-body text-muted">No quotes out.</p>
            ) : (
              <ul>
                {f.quotes.map((q) => (
                  <li key={q.id} className="flex items-center gap-4 border-b border-border py-3.5 last:border-0">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-subhead">{q.title}</span>
                      <span className="block text-body text-muted">
                        {q.client} · {q.number}
                        {q.validUntil ? ` · good until ${dayLabel(new Date(`${q.validUntil}T12:00:00Z`), now)}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0">{money(q.amount, f.currency)}</span>
                    <span className="shrink-0 rounded-md bg-subtle px-2.5 py-1 text-small capitalize text-muted">
                      {q.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Owed to you">
            {f.owed === 0 ? (
              <p className="py-4 text-body text-muted">Nothing outstanding.</p>
            ) : (
              <>
                <p className="text-display font-semibold text-amber">
                  {money(f.owed, f.currency)}
                </p>
                <ul className="mt-4">
                  {f.invoices.filter((i) => i.status === "sent").map((i) => (
                    <li key={i.id} className="flex items-center gap-3 border-b border-border py-3 last:border-0">
                      <span className="min-w-0 flex-1 truncate text-body">{i.client}</span>
                      <span className="text-body">{money(i.amount, f.currency)}</span>
                      {i.late > 0 ? (
                        <span className="shrink-0 text-small text-amber">{i.late}d</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>

          <Card title="Recent outgoings">
            <ul>
              {f.expenses.map((e) => (
                <li key={e.id} className="border-b border-border py-3 last:border-0">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="truncate text-body">{e.description}</span>
                    <span className="shrink-0 text-body">−{money(e.amount, f.currency)}</span>
                  </div>
                  <p className="mt-1 text-small text-muted">
                    {dayLabel(new Date(`${e.date}T12:00:00Z`), now)}
                    {e.recurring ? ` · ${e.recurring}` : ""}
                    {/* An expense you cannot evidence is a number you
                        cannot defend in January. */}
                    {e.receipt ? " · receipt" : " · no receipt"}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}

function Tile({
  label, value, note, tone = "",
}: { label: string; value: string; note: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-6">
      <p className="text-body text-muted">{label}</p>
      <p className={`mt-2 text-display font-semibold ${tone}`}>{value}</p>
      <p className="mt-2 text-small text-muted">{note}</p>
    </div>
  );
}
