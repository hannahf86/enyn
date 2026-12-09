/**
 * What actually fits in a day.
 *
 * Pure, and the most opinionated file in the codebase, so it is worth
 * saying what it refuses to do.
 *
 * It does not move your work. A task sits on the day it is due, full
 * stop — a planner that quietly shuffles things to make the week look
 * achievable is lying to you about a promise you made somebody else.
 *
 * It does not hide the overflow. Five tasks is the most a day shows,
 * but the ones that did not make it are counted and named, because the
 * sixth task does not stop existing when it falls off the card.
 *
 * It does not guess at an estimate. A task with no estimate counts as
 * nothing against the day and is flagged, because a day that looks
 * half empty for want of three numbers is worse than one that admits
 * it does not know.
 */
export type PlannableTask = {
  id: string;
  title: string;
  project: string | null;
  estimateMins: number | null;
  /**
   * Already has time on the calendar that day.
   *
   * Its estimate does not count again: the block *is* the hours. A
   * planner that adds both tells you Monday is nine hours long when
   * you booked three of them for the very task it is counting twice.
   */
  booked: boolean;
};

export type DayPlan = {
  /** What the day shows, in the order it would be done. */
  placed: PlannableTask[];
  /** Due today and off the bottom of the card. Named, never silent. */
  overflow: PlannableTask[];
  /** Minutes you have, after breaks. */
  capacityMins: number;
  /** Minutes already spoken for: blocks, plus estimates of the rest. */
  committedMins: number;
  /** Tasks due today with nobody's guess at how long they take. */
  unestimated: number;
  /** Negative when the day does not fit. */
  freeMins: number;
  over: boolean;
};

export const MAX_PER_DAY = 5;

export function dayCapacity(workMins: number, breakMins: number): number {
  return Math.max(0, workMins - breakMins);
}

export function planDay({
  tasks, workMins, breakMins, blockedMins = 0, maxTasks = MAX_PER_DAY,
}: {
  tasks: PlannableTask[];
  workMins: number;
  breakMins: number;
  /** Time already given to calls and deep work on the calendar. */
  blockedMins?: number;
  maxTasks?: number;
}): DayPlan {
  const capacityMins = dayCapacity(workMins, breakMins);
  const placed = tasks.slice(0, maxTasks);
  const overflow = tasks.slice(maxTasks);

  // Everything due today counts against the day, whether or not it fits
  // on the card — the card is a view, the day is the day. Except what
  // is already on the calendar, which blockedMins has counted once
  // already.
  const estimated = tasks
    .filter((t) => !t.booked)
    .reduce((n, t) => n + (t.estimateMins ?? 0), 0);
  const committedMins = blockedMins + estimated;

  return {
    placed,
    overflow,
    capacityMins,
    committedMins,
    unestimated: tasks.filter((t) => t.estimateMins === null && !t.booked).length,
    freeMins: capacityMins - committedMins,
    over: committedMins > capacityMins,
  };
}

/** "6h 30m of 7h" — the sentence the bar is drawing. */
export function loadRatio(plan: DayPlan): number {
  if (plan.capacityMins === 0) return plan.committedMins > 0 ? 1 : 0;
  return Math.min(1, plan.committedMins / plan.capacityMins);
}
