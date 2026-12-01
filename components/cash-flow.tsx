"use client";

import { useState } from "react";
import type { Week } from "@/lib/finances";
import { money } from "@/lib/format";

/**
 * Money in against money out, by week.
 *
 * Grouped bars rather than stacked, because the question is "did I earn
 * more than I spent", and a stack makes you do arithmetic to answer it.
 * One axis: both series are pounds, so there is no excuse for two.
 *
 * The two colours pass the palette checks with their colourblind
 * separation in the band that requires a second channel, so the bars
 * carry value labels, sit in labelled pairs with a gap between them, and
 * the same numbers appear in a table underneath. Nobody has to tell teal
 * from pink to read this.
 */
export function CashFlow({ weeks, currency }: { weeks: Week[]; currency: string }) {
  const [hover, setHover] = useState<{ week: number; series: "income" | "outgoings" } | null>(null);
  const peak = Math.max(1, ...weeks.flatMap((w) => [w.income, w.outgoings]));
  const live = weeks.filter((w) => w.income || w.outgoings);

  if (live.length === 0) {
    return <p className="py-10 text-center text-body text-muted">Nothing in or out this month yet.</p>;
  }

  return (
    <figure>
      <figcaption className="flex items-center gap-5">
        {[
          ["income", "Income", "bg-income"],
          ["outgoings", "Outgoings", "bg-outgoings"],
        ].map(([key, label, bar]) => (
          <span key={key} className="flex items-center gap-2 text-body text-muted">
            <span aria-hidden className={`size-2.5 rounded-full ${bar}`} />
            {label}
          </span>
        ))}
      </figcaption>

      <div className="mt-6 flex h-52 items-end gap-6">
        {weeks.map((w, i) => (
          <div key={w.label} className="flex flex-1 flex-col items-center gap-3">
            {/* Two bars, 2px apart, each anchored to the baseline. */}
            <div className="flex h-40 w-full items-end justify-center gap-[2px] pt-5">
              {(["income", "outgoings"] as const).map((series) => {
                const value = w[series];
                const on = hover?.week === i && hover.series === series;
                return (
                  <div
                    key={series}
                    className="relative flex h-full w-7 items-end"
                    onMouseEnter={() => setHover({ week: i, series })}
                    onMouseLeave={() => setHover(null)}
                  >
                    {on ? (
                      <span className="absolute -top-1 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-workspace px-2 py-1 text-small">
                        {series === "income" ? "Income" : "Outgoings"} ·{" "}
                        {money(value, currency)}
                      </span>
                    ) : null}
                    {/* The value, written above the bar. Only where
                        there is one: a number on every mark is noise,
                        and £0 over a bar of no height is worse. */}
                    <span
                      className={`relative w-full rounded-t ${
                        series === "income" ? "bg-income" : "bg-outgoings"
                      } ${on ? "opacity-80" : ""}`}
                      style={{ height: `${Math.max((value / peak) * 100, value ? 2 : 0)}%` }}
                    >
                      {value > 0 ? (
                        <span className="absolute inset-x-0 -top-5 text-center text-small text-muted">
                          {value >= 1000 ? `${Math.round(value / 100) / 10}k` : Math.round(value)}
                        </span>
                      ) : null}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="text-small text-muted">{w.label}</p>
          </div>
        ))}
      </div>

      {/* The numbers, for anyone the bars do not serve. */}
      <table className="mt-6 w-full text-body">
        <caption className="sr-only">Income and outgoings by week this month</caption>
        <thead>
          <tr className="text-left text-small uppercase tracking-wider text-muted">
            <th scope="col" className="pb-2 font-normal">Week</th>
            <th scope="col" className="pb-2 text-right font-normal">Income</th>
            <th scope="col" className="pb-2 text-right font-normal">Outgoings</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w.label} className="border-t border-border">
              <th scope="row" className="py-2 text-left font-normal text-muted">{w.label}</th>
              <td className="py-2 text-right">{money(w.income, currency)}</td>
              <td className="py-2 text-right">{money(w.outgoings, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
