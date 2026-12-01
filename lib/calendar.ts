import { addDays, clockTime, isoDate, londonParts, londonWeekday, startOfDay } from "./dates";

/**
 * Where a block sits on the grid.
 *
 * Pure, and separate from the component, because the two interesting
 * questions — what happens when blocks overlap, and what happens on the
 * two days a year that are not 24 hours long — are answerable here and
 * only guessable from a screenshot.
 */
export type Block = {
  id: string;
  title: string;
  kind: string;
  project: string | null;
  from: string;
  to: string;
};

export type Placed = Block & {
  /** Percentages of the visible window, so the grid can be any height. */
  top: number;
  height: number;
  /** Which of `columns` side-by-side slots this one takes. */
  column: number;
  columns: number;
  /** Visible length, so a short block can be drawn as one line. */
  minutes: number;
  fromLabel: string;
  toLabel: string;
  clippedStart: boolean;
  clippedEnd: boolean;
};

/** The window the grid draws. Outside it, blocks are clipped, not dropped. */
export const DAY_FROM = 8 * 60;
export const DAY_TO = 20 * 60;

export function minutesInto(day: Date, at: Date): number {
  return Math.round((at.getTime() - day.getTime()) / 60_000);
}

/** Monday first. The week someone means when they say "this week". */
export function weekDays(anchor: Date): Date[] {
  const start = startOfDay(anchor);
  const monday = addDays(start, 1 - londonWeekday(start));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export function monthDays(anchor: Date): Date[] {
  const { y, m } = londonParts(anchor);
  const first = startOfDay(new Date(Date.UTC(y, m - 1, 1, 12)));
  const gridStart = addDays(first, 1 - londonWeekday(first));
  // Six rows always: a month that needs five should not resize the page
  // when you page to one that needs six.
  return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
}

export function blocksOn(blocks: Block[], day: Date): Block[] {
  const key = isoDate(day);
  return blocks.filter((b) => isoDate(new Date(b.from)) === key);
}

/**
 * Lay one day's blocks out, side by side where they overlap.
 *
 * Two blocks at the same time is not an error — a call you accepted
 * during deep work is exactly the thing you want to see. They share the
 * width rather than one hiding the other.
 */
export function layoutDay(
  blocks: Block[],
  day: Date,
  from = DAY_FROM,
  to = DAY_TO,
): Placed[] {
  const span = to - from;

  const sized = blocks
    .map((b) => {
      const startMin = minutesInto(day, new Date(b.from));
      const endMin = minutesInto(day, new Date(b.to));
      return { b, startMin, endMin };
    })
    // Entirely outside the window: not drawn at all.
    .filter(({ startMin, endMin }) => endMin > from && startMin < to)
    .sort((x, y) => x.startMin - y.startMin || x.endMin - y.endMin);

  // Cluster anything that overlaps anything else in the cluster, then
  // hand out columns within it. Greedy is right here: the clusters are
  // tiny and a day with six overlapping blocks has a worse problem than
  // its layout.
  const placed: Placed[] = [];
  let cluster: typeof sized = [];
  let clusterEnd = -Infinity;

  const flush = () => {
    const columns: number[] = []; // end minute of the last block in each
    const assigned = cluster.map((item) => {
      let col = columns.findIndex((end) => end <= item.startMin);
      if (col === -1) {
        col = columns.length;
        columns.push(item.endMin);
      } else {
        columns[col] = item.endMin;
      }
      return { ...item, col };
    });

    for (const { b, startMin, endMin, col } of assigned) {
      const visibleStart = Math.max(startMin, from);
      const visibleEnd = Math.min(endMin, to);
      placed.push({
        ...b,
        top: ((visibleStart - from) / span) * 100,
        height: Math.max(((visibleEnd - visibleStart) / span) * 100, 1.5),
        column: col,
        columns: columns.length,
        minutes: visibleEnd - visibleStart,
        fromLabel: clockTime(new Date(b.from)),
        toLabel: clockTime(new Date(b.to)),
        clippedStart: startMin < from,
        clippedEnd: endMin > to,
      });
    }
    cluster = [];
    clusterEnd = -Infinity;
  };

  for (const item of sized) {
    if (cluster.length && item.startMin >= clusterEnd) flush();
    cluster.push(item);
    clusterEnd = Math.max(clusterEnd, item.endMin);
  }
  if (cluster.length) flush();

  return placed;
}

/** The hour lines down the side of the grid. */
export function hourMarks(from = DAY_FROM, to = DAY_TO): number[] {
  const marks: number[] = [];
  for (let m = from; m <= to; m += 60) marks.push(m);
  return marks;
}

export function hourLabel(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:00`;
}

/**
 * Colour says what kind of work it is; the label says it too.
 *
 * Two of these are neighbours on the wheel, and one in twelve men cannot
 * tell them apart, so the kind is written on every block as well. Colour
 * is never the only thing carrying the meaning.
 */
export const KIND_TOKENS: Record<string, { bar: string; text: string; label: string }> = {
  client:      { bar: "bg-link",    text: "text-link",    label: "Client work" },
  development: { bar: "bg-action",  text: "text-action",  label: "Development" },
  call:        { bar: "bg-amber",   text: "text-amber",   label: "Call" },
  admin:       { bar: "bg-control", text: "text-control", label: "Admin" },
};
