/**
 * Dates, in London, always named.
 *
 * Vercel runs in UTC and the browser does not. An unnamed zone means the
 * server and the client disagree about which day it is for anyone working
 * late, and the same calendar block renders an hour apart either side of a
 * hydration. Every date question in Enyn goes through here.
 *
 * Pure: no React, no next/headers. That is what makes it testable, and the
 * clock changes are exactly the thing worth testing.
 */
export const ZONE = "Europe/London";

const FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONE,
  hour12: false,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

type Parts = { y: number; m: number; d: number; hh: number; mm: number; ss: number };

/** What the clock on a London wall says at this instant. */
export function londonParts(at: Date): Parts {
  const p = Object.fromEntries(
    FORMAT.formatToParts(at).map((x) => [x.type, x.value]),
  ) as Record<string, string>;
  return {
    y: +p.year,
    m: +p.month,
    d: +p.day,
    // 24:00 is midnight at the end of the day in some locales' output.
    hh: +p.hour % 24,
    mm: +p.minute,
    ss: +p.second,
  };
}

/** The instant at which a given London wall-clock date began. */
export function startOfDay(at: Date): Date {
  const { y, m, d } = londonParts(at);
  // Guess at UTC midnight, measure how far off London is at that guess,
  // then correct. Twice, because on the two days a year the clocks move
  // the first correction can land on the other side of the change.
  let guess = Date.UTC(y, m - 1, d);
  for (let i = 0; i < 2; i++) {
    const p = londonParts(new Date(guess));
    const drift =
      (p.hh * 3600 + p.mm * 60 + p.ss) * 1000 +
      (p.d === d ? 0 : p.d > d || p.m > m || p.y > y ? 86_400_000 : -86_400_000);
    guess -= drift;
  }
  return new Date(guess);
}

export function addDays(at: Date, days: number): Date {
  const { y, m, d } = londonParts(at);
  return startOfDay(new Date(Date.UTC(y, m - 1, d + days, 12)));
}

/** Monday to Sunday, the week this instant falls in. */
export function weekRange(at: Date): { from: Date; to: Date } {
  const start = startOfDay(at);
  // getUTCDay on a London midnight is the right weekday because the
  // instant is the same moment; 0 is Sunday, which we want as 7.
  const weekday = londonWeekday(start);
  const from = addDays(start, 1 - weekday);
  return { from, to: addDays(from, 7) };
}

export function londonWeekday(at: Date): number {
  const name = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONE,
    weekday: "short",
  }).format(at);
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(name) + 1;
}

/** 2026-12-01, for comparing against a date column. */
export function isoDate(at: Date): string {
  const { y, m, d } = londonParts(at);
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** "09:00", for the schedule. */
export function clockTime(at: Date): string {
  const { hh, mm } = londonParts(at);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

/** "Wed, 2 Dec", or "Today" / "Tomorrow" when that reads better. */
export function dayLabel(at: Date, now: Date): string {
  const a = isoDate(at);
  if (a === isoDate(now)) return "Today";
  if (a === isoDate(addDays(now, 1))) return "Tomorrow";
  // Built from parts rather than taken whole: en-GB renders this as
  // "Fri 4 Dec", and the designs use "Fri, 4 Dec".
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: ZONE,
      weekday: "short",
      day: "numeric",
      month: "short",
    })
      .formatToParts(at)
      .map((x) => [x.type, x.value]),
  ) as Record<string, string>;
  return `${p.weekday}, ${p.day} ${p.month}`;
}

/** How long something has been waiting, in whole days. */
export function daysSince(at: Date, now: Date): number {
  return Math.max(
    0,
    Math.round((startOfDay(now).getTime() - startOfDay(at).getTime()) / 86_400_000),
  );
}

/** "October 2026" — the right grain for "a client since". */
export function monthLabel(at: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONE,
    month: "long",
    year: "numeric",
  }).format(at);
}

/** "1 day", "9 days" — the plural is not optional. */
export function dayCount(days: number): string {
  return `${days} ${days === 1 ? "day" : "days"}`;
}
