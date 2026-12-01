import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { PageHeader, PrimaryButton } from "@/components/ui";
import { WeekGrid } from "@/components/week-grid";
import { MonthGrid } from "@/components/month-grid";
import { loadSchedule } from "@/lib/schedule";
import { KIND_TOKENS, monthDays, weekDays } from "@/lib/calendar";
import { addDays, isoDate, londonParts, startOfDay } from "@/lib/dates";

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; date?: string }>;
}) {
  return (
    <>
      <PageHeader
        eyebrow="YOUR TIME"
        title="Calendar"
        lede="What you have set aside, and for what."
        action={<PrimaryButton>+ Block out time</PrimaryButton>}
      />
      <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-xl border border-border bg-surface" />}>
        <Schedule search={searchParams} />
      </Suspense>
    </>
  );
}

async function Schedule({
  search,
}: { search: Promise<{ view?: string; date?: string }> }) {
  // Request time, before the clock is read. "Today" cannot be part of a
  // prerendered shell: it would be a different day by morning.
  await connection();

  const { view = "week", date } = await search;
  const today = startOfDay(new Date());

  // A date in the URL is a guess until proven otherwise — a typo should
  // land you on this week rather than in 1970.
  const parsed = date && /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? new Date(`${date}T12:00:00Z`)
    : today;
  const anchor = Number.isNaN(parsed.getTime()) ? today : startOfDay(parsed);
  const month = view === "month";

  const days = month ? monthDays(anchor) : weekDays(anchor);
  const from = days[0];
  const to = addDays(days[days.length - 1], 1);
  const blocks = await loadSchedule(from, to);

  const step = month ? 31 : 7;
  const back = isoDate(month ? shiftMonth(anchor, -1) : addDays(anchor, -step));
  const forward = isoDate(month ? shiftMonth(anchor, 1) : addDays(anchor, step));

  const heading = month
    ? new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", month: "long", year: "numeric" }).format(anchor)
    : `${label(days[0])} – ${label(days[6])}`;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <nav aria-label="Change dates" className="flex items-center gap-2">
          <Move href={`/calendar?view=${view}&date=${back}`} label={`Previous ${month ? "month" : "week"}`}>←</Move>
          <Move href={`/calendar?view=${view}&date=${isoDate(today)}`} label="Today">Today</Move>
          <Move href={`/calendar?view=${view}&date=${forward}`} label={`Next ${month ? "month" : "week"}`}>→</Move>
        </nav>

        <h2 className="text-subhead font-semibold">{heading}</h2>

        <div className="ml-auto flex gap-1 rounded-lg border border-border p-1">
          {["week", "month"].map((v) => (
            <Link
              key={v}
              href={`/calendar?view=${v}&date=${isoDate(anchor)}`}
              aria-current={v === view ? "page" : undefined}
              className={`rounded-md px-4 py-1.5 text-body capitalize ${
                v === view ? "bg-action text-white" : "text-muted hover:text-text"
              }`}
            >
              {v}
            </Link>
          ))}
        </div>
      </div>

      {month ? (
        <MonthGrid days={days} blocks={blocks} today={today} month={londonParts(anchor).m} />
      ) : (
        <WeekGrid days={days} blocks={blocks} today={today} />
      )}

      {/* The key is a list of what the colours mean, which is only a
          convenience: every block is labelled with its kind as well. */}
      <ul className="mt-5 flex flex-wrap gap-5">
        {Object.entries(KIND_TOKENS).map(([key, tone]) => (
          <li key={key} className="flex items-center gap-2 text-body text-muted">
            <span aria-hidden className={`size-2.5 rounded-full ${tone.bar}`} />
            {tone.label}
          </li>
        ))}
      </ul>
    </>
  );
}

function Move({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="rounded-lg border border-border px-3.5 py-1.5 text-body text-muted hover:border-control hover:text-text"
    >
      {children}
    </Link>
  );
}

function shiftMonth(at: Date, by: number): Date {
  const { y, m } = londonParts(at);
  return startOfDay(new Date(Date.UTC(y, m - 1 + by, 1, 12)));
}

function label(d: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London", day: "numeric", month: "short",
  }).format(d);
}
