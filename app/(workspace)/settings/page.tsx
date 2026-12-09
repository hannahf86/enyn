import { Suspense } from "react";
import { Card, PageHeader } from "@/components/ui";
import { SettingsForm, Field } from "@/components/settings-form";
import { loadSettings } from "@/lib/settings";
import { saveBusiness, saveMoney, saveStages, saveWorkingDays } from "./actions";

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="PREFERENCES"
        title="Settings"
        lede="How Enyn works for you, and what goes on an invoice."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl border border-border bg-surface" />}>
        <Panels />
      </Suspense>
    </>
  );
}

async function Panels() {
  const { live, settings: s, stages, areas, days } = await loadSettings();

  return (
    <div className="max-w-3xl space-y-6">
      {!live ? (
        <p className="rounded-lg border border-border bg-subtle px-5 py-4 text-body text-muted">
          There is no database yet, so these are example details and saving
          will tell you so. The forms and their checks are real.
        </p>
      ) : null}

      <Card title="Your business">
        <SettingsForm action={saveBusiness}>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Business name" name="businessName" value={s.businessName}
                   hint="What a client sees at the top of an invoice." />
            <Field label="Trading as" name="tradingAs" value={s.tradingAs} />
            <Field label="Email" name="email" value={s.email} type="email" />
            <Field label="Phone" name="phone" value={s.phone} />
            <Field label="Website" name="website" value={s.website} />
            <Field label="VAT number" name="vatNumber" value={s.vatNumber} />
            <Field label="Company number" name="companyNumber" value={s.companyNumber} />
            <Field label="Invoice prefix" name="invoicePrefix" value={s.invoicePrefix}
                   hint="AM gives AM-0001. Numbering starts at one per workspace." />
          </div>
          <div className="mt-5">
            <Field label="Address" name="address" value={s.address} rows={3} />
          </div>

          <h3 className="mt-8 text-small uppercase tracking-wider text-muted">
            Getting paid
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Bank" name="bankName" value={s.bankName} />
            <Field label="Account name" name="accountName" value={s.accountName} />
            <Field label="Account number" name="accountNumber" value={s.accountNumber} />
            <Field label="Sort code" name="sortCode" value={s.sortCode} />
          </div>
          <div className="mt-5 grid grid-cols-1 gap-5">
            <Field label="Payment terms" name="paymentTerms" value={s.paymentTerms} rows={2} />
            <Field label="Invoice footer" name="invoiceFooter" value={s.invoiceFooter} rows={2} />
          </div>

          <h3 className="mt-8 text-small uppercase tracking-wider text-muted">
            How an invoice looks
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Logo URL" name="logoUrl" value={s.logoUrl} />
            <div>
              <Field label="Brand colour" name="brandColour" value={s.brandColour}
                     hint="Six hex digits. Anything else falls back to the default." />
              {/* The one place a colour is a literal rather than a token:
                  an invoice prints, and a token resolves against whoever
                  is looking at it. */}
              <span
                aria-hidden
                className="mt-3 block h-2 w-full rounded-full"
                style={{ background: s.brandColour }}
              />
            </div>
          </div>
        </SettingsForm>
      </Card>

      <Card title="Money">
        <SettingsForm action={saveMoney}>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Currency" name="currency" value={s.currency}
                   hint="Three letters: GBP, EUR, USD." />
            <Field label="Set aside for tax" name="taxPct" value={s.taxPct} type="number"
                   hint="A percentage of what you are paid. Enyn only tells you the number." />
          </div>
        </SettingsForm>
      </Card>

      <Card title="Your working week">
        <p className="text-body text-muted">
          How long each day is, how much of it is breaks, and what kind
          of work it is for. The schedule uses these to fill itself in: a
          design task heads for a design day, and when that day is full
          it moves to the next one and says so. A day set to nothing is a
          day off, and a day left open takes whatever is due.
        </p>
        <SettingsForm action={saveWorkingDays}>
          <table className="mt-5 w-full text-body">
            <thead>
              <tr className="text-left text-small uppercase tracking-wider text-muted">
                <th scope="col" className="pb-3 font-normal">Day</th>
                <th scope="col" className="pb-3 font-normal">Hours</th>
                <th scope="col" className="pb-3 font-normal">Of which breaks</th>
                <th scope="col" className="pb-3 font-normal">For</th>
              </tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.weekday} className="border-t border-border">
                  <th scope="row" className="py-2 text-left font-normal">
                    <label htmlFor={`f-work-${d.weekday}`}>{d.label}</label>
                  </th>
                  <td className="py-2 pr-4">
                    <input
                      id={`f-work-${d.weekday}`}
                      name={`work-${d.weekday}`}
                      type="number"
                      min="0"
                      max="24"
                      step="0.5"
                      defaultValue={d.workMins / 60}
                      className="w-24 rounded-lg border border-border bg-subtle px-3 py-2 text-body text-text focus:border-control"
                    />
                  </td>
                  <td className="py-2 pr-4">
                    <input
                      aria-label={`${d.label} breaks, in hours`}
                      name={`break-${d.weekday}`}
                      type="number"
                      min="0"
                      max="24"
                      step="0.25"
                      defaultValue={d.breakMins / 60}
                      className="w-24 rounded-lg border border-border bg-subtle px-3 py-2 text-body text-text focus:border-control"
                    />
                  </td>
                  <td className="py-2">
                    <select
                      aria-label={`What ${d.label} is for`}
                      name={`area-${d.weekday}`}
                      defaultValue={d.areaId ?? ""}
                      className="w-40 rounded-lg border border-border bg-subtle px-3 py-2 text-body text-text focus:border-control"
                    >
                      <option value="">Anything</option>
                      {areas.map((a) => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </SettingsForm>
      </Card>

      <Card title="Project stages">
        <p className="text-body text-muted">
          Every project moves through these four, and milestones sit inside
          them. You can rename them; there are always four.
        </p>
        <SettingsForm action={saveStages}>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {stages.map((stage) => (
              <Field
                key={stage.id}
                label={`Stage ${stage.key}`}
                name={`stage-${stage.key}`}
                value={stage.name}
              />
            ))}
          </div>
        </SettingsForm>
      </Card>

      <Card title="Not here yet">
        <ul className="space-y-2 text-body text-muted">
          <li>Signing in, and inviting a client to their own view.</li>
          <li>Plans and billing.</li>
          <li>A light theme. The switch in the sidebar does nothing yet.</li>
        </ul>
      </Card>
    </div>
  );
}
