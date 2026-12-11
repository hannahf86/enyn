import Link from "next/link";
import { Card } from "@/components/ui";
import { money } from "@/lib/format";
import { dayLabel } from "@/lib/dates";
import type { Dashboard } from "@/lib/dashboard";

export function MoneyCard({
  money: m, now,
}: { money: Dashboard["money"]; now: Date }) {
  return (
    <Card
      title="Finance"
      action={<Link href="/finances" className="text-body text-link">New invoice →</Link>}
    >
      <h3 className="text-small uppercase tracking-wider text-muted">Income</h3>
      {m.incoming.length === 0 ? (
        <p className="mt-3 text-body text-muted">Nothing outstanding.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {m.incoming.map((i) => (
            <li key={i.id}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-body">{i.client}</span>
                <span className="shrink-0 text-body">{money(i.amount)}</span>
              </div>
              <p className="mt-0.5 flex items-baseline justify-between gap-3 text-small text-muted">
                <span className="truncate">{i.description}</span>
                {i.due ? (
                  <span className={`shrink-0 ${i.late ? "text-amber" : ""}`}>
                    {i.late
                      ? `${i.late}d late`
                      : `due ${dayLabel(new Date(`${i.due}T12:00:00Z`), now)}`}
                  </span>
                ) : null}
              </p>
            </li>
          ))}
        </ul>
      )}

      <h3 className="mt-8 text-small uppercase tracking-wider text-muted">Outgoings</h3>
      <ul className="mt-3 space-y-2">
        {m.outgoings.map((o) => (
          <li key={o.id} className="flex items-baseline justify-between gap-3 text-body">
            <span className="truncate">
              {o.description}
              {o.recurring ? (
                <span className="text-muted"> · {o.recurring}</span>
              ) : null}
            </span>
            <span className="shrink-0 text-muted">−{money(o.amount)}</span>
          </li>
        ))}
      </ul>

      {/* mt-auto, not mt-8: when the card is taller than its contents the
          totals stay at the bottom rather than hanging under the last
          outgoing. */}
      <dl className="mt-auto flex justify-between border-t border-border pt-5 text-body">
        <div>
          <dt className="text-small text-muted">Owed to you</dt>
          <dd className="mt-1 text-heading font-semibold">{money(m.inTotal)}</dd>
        </div>
        <div className="text-right">
          <dt className="text-small text-muted">Out, this month</dt>
          <dd className="mt-1 text-heading font-semibold">{money(m.outTotal)}</dd>
        </div>
      </dl>
    </Card>
  );
}
