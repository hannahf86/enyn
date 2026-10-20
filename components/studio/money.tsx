// Money on the move
// Outstanding invoices with a total, a status-coloured list, and the "claimed
// by client" confirmation banner.
import { Panel } from "./panel";
import { invoices, invoiceTotal, type Invoice } from "@/lib/studio/data";

const statusClass: Record<Invoice["status"], string> = {
  Overdue: "text-red-400",
  Due: "text-studio-fg",
  "Confirm payment": "text-grape-fg",
  Issued: "text-studio-muted",
};

const gbp = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  maximumFractionDigits: 0,
});

export function Money() {
  return (
    <Panel title="Money on the move" action="Invoices">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <p className="text-3xl font-semibold tracking-tight text-studio-fg">
            {gbp.format(invoiceTotal)}
          </p>
          <p className="text-xs text-studio-muted">incl VAT</p>
        </div>
        <p className="text-xs text-studio-muted">
          {invoices.length} outstanding
        </p>
      </div>
      <ul className="divide-y divide-studio-border">
        {invoices.map((i) => (
          <li key={i.client} className="flex items-center justify-between py-2.5">
            <span className="truncate text-sm text-studio-fg">{i.client}</span>
            <span className="flex items-center gap-3">
              <span className={`text-xs ${statusClass[i.status]}`}>
                {i.status}
              </span>
              <span className="w-14 text-right text-sm text-studio-fg">
                {gbp.format(i.amount)}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-4 rounded-xl bg-grape-soft px-4 py-3">
        <p className="text-sm text-grape-fg">£600 claimed by client</p>
        <p className="text-xs text-grape-fg/70">
          Awaiting your confirmation. Not paid yet.
        </p>
      </div>
    </Panel>
  );
}
