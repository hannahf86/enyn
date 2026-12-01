// Money on the move
// Outstanding invoices with a total, a status-coloured list, and a dynamic
// "claimed by client" banner when an invoice is awaiting confirmation.
import { Panel } from "./panel";
import type { MoneyData } from "@/lib/studio/queries";
import type { InvoiceStatus } from "@/lib/supabase/database.types";

const statusLabel: Record<InvoiceStatus, string> = {
  draft: "Draft",
  issued: "Issued",
  due: "Due",
  overdue: "Overdue",
  confirm_payment: "Confirm payment",
  paid: "Paid",
};

const statusClass: Record<InvoiceStatus, string> = {
  draft: "text-studio-muted",
  issued: "text-studio-muted",
  due: "text-studio-fg",
  overdue: "text-red-400",
  confirm_payment: "text-grape-fg",
  paid: "text-studio-muted",
};

const gbp = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  maximumFractionDigits: 0,
});

export function Money({ data }: { data: MoneyData }) {
  const claimed = data.items.find((i) => i.status === "confirm_payment");

  return (
    <Panel title="Money on the move" action="Invoices">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <p className="text-3xl font-semibold tracking-tight text-studio-fg">
            {gbp.format(data.totalPence / 100)}
          </p>
          <p className="text-xs text-studio-muted">incl VAT</p>
        </div>
        <p className="text-xs text-studio-muted">{data.count} outstanding</p>
      </div>
      {data.items.length === 0 ? (
        <p className="py-4 text-center text-sm text-studio-muted">
          Nothing outstanding.
        </p>
      ) : (
        <ul className="divide-y divide-studio-border">
          {data.items.map((i) => (
            <li key={i.id} className="flex items-center justify-between py-2.5">
              <span className="truncate text-sm text-studio-fg">{i.client}</span>
              <span className="flex items-center gap-3">
                <span className={`text-xs ${statusClass[i.status]}`}>
                  {statusLabel[i.status]}
                </span>
                <span className="w-14 text-right text-sm text-studio-fg">
                  {gbp.format(i.amountPence / 100)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {claimed ? (
        <div className="mt-4 rounded-xl bg-grape-soft px-4 py-3">
          <p className="text-sm text-grape-fg">
            {gbp.format(claimed.amountPence / 100)} claimed by client
          </p>
          <p className="text-xs text-grape-fg/70">
            Awaiting your confirmation. Not paid yet.
          </p>
        </div>
      ) : null}
    </Panel>
  );
}
