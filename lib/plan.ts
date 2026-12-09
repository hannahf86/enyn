/**
 * Where the week's work actually goes.
 *
 * Pure, and the most opinionated file in the codebase, so it is worth
 * saying what it does and what it refuses to do.
 *
 * **A task lands on the day it is due, if that day will take it.** That
 * is the whole idea: you set a due date and a rough estimate, and the
 * week fills itself in. Nothing here asks you to drag anything.
 *
 * **A day will only take work of its own kind.** Days have an area —
 * design, development, admin — set once in settings, and a design task
 * goes to a design day. A day with no area takes anything. This is the
 * one rule that overrides the due date, because a Wednesday spent
 * switching between three kinds of work is the thing the areas exist to
 * prevent.
 *
 * **When the day it is due will not take it, it moves to the next day
 * that will**, and only backwards if the week has nothing after it. An
 * earlier version of this file refused to move work at all, on the
 * grounds that shuffling things to make the week look achievable is a
 * lie. That was wrong in a narrower way than it sounds: moving a task
 * is only a lie if you hide it, so every task that did not land on its
 * due date is marked `moved`, and every one that landed after it is
 * marked `late`.
 *
 * **It does not hide what will not fit.** Five tasks is the most a day
 * takes. A task that no day in the horizon can hold comes back in
 * `unplaced` rather than falling off the end quietly.
 *
 * **It does not guess at an estimate.** A task with no estimate counts
 * as nothing against the day and is flagged, because a day that looks
 * half empty for want of three numbers is worse than one that admits it
 * does not know.
 *
 * **It never counts the same hour twice.** A task with time already on
 * the calendar is pinned to that day and its estimate is ignored: the
 * block *is* the hours. A planner that adds both tells you Monday is
 * nine hours long when you booked three of them for the very task it is
 * counting twice.
 */

export type PlannableTask = {
  id: string;
  title: string;
  project: string | null;
  estimateMins: number | null;
  /** ISO date. Null means no deadline, so it fills gaps and is never late. */
  dueDate: string | null;
  /** Which kind of day this belongs on. Null goes anywhere. */
  areaKey: string | null;
  /**
   * ISO date of a calendar block for this task, if there is one.
   *
   * It pins the task to that day and silences its estimate — the day's
   * `blockedMins` has already counted those hours once.
   */
  bookedOn: string | null;
  /** Lower goes first among tasks due the same day. */
  orderIndex?: number;
};

/** A day as settings describes it, before any task is on it. */
export type WeekDay = {
  /** ISO date. */
  date: string;
  /** The kind of work this day is for. Null takes anything. */
  areaKey: string | null;
  areaName: string | null;
  workMins: number;
  breakMins: number;
  /** Minutes already given to calls and deep work on the calendar. */
  blockedMins: number;
};

export type PlacedTask = PlannableTask & {
  /** Did not land on the day it was due. */
  moved: boolean;
  /** Landed after the day it was due. The honest kind of moved. */
  late: boolean;
  /** Pinned here by a calendar block rather than placed by the planner. */
  booked: boolean;
};

export type PlannedDay = WeekDay & {
  /** What the day holds, in the order it would be done. */
  placed: PlacedTask[];
  /** Minutes you have, after breaks. */
  capacityMins: number;
  /** Minutes spoken for: blocks, plus the estimates of everything else here. */
  committedMins: number;
  /** Tasks here with nobody's guess at how long they take. */
  unestimated: number;
  /** Negative when the day does not fit. */
  freeMins: number;
  over: boolean;
  full: boolean;
};

export type WeekPlan = {
  days: PlannedDay[];
  /**
   * No day in the horizon could hold these. Either the week is full or
   * nothing in it does their kind of work.
   */
  unplaced: PlannableTask[];
};

export const MAX_PER_DAY = 5;

export function dayCapacity(workMins: number, breakMins: number): number {
  return Math.max(0, workMins - breakMins);
}

/** A day takes a task if it is the right kind of day. */
function areaFits(day: WeekDay, task: PlannableTask): boolean {
  return day.areaKey === null || task.areaKey === null || day.areaKey === task.areaKey;
}

/** Sort key: soonest deadline first, no deadline last, then by hand order. */
function byDue(a: PlannableTask, b: PlannableTask): number {
  if (a.dueDate !== b.dueDate) {
    if (a.dueDate === null) return 1;
    if (b.dueDate === null) return -1;
    return a.dueDate < b.dueDate ? -1 : 1;
  }
  return (a.orderIndex ?? 0) - (b.orderIndex ?? 0);
}

export function planWeek({
  tasks, days, maxPerDay = MAX_PER_DAY,
}: {
  tasks: PlannableTask[];
  /** The horizon, in order. A day with no working minutes still appears. */
  days: WeekDay[];
  maxPerDay?: number;
}): WeekPlan {
  // A day starts out holding whatever the calendar already put on it,
  // which can be more than the day is long before any task is placed:
  // a call booked on a day off is an overrun with nothing planned.
  const built: PlannedDay[] = days.map((d) => {
    const capacityMins = dayCapacity(d.workMins, d.breakMins);
    return {
      ...d,
      placed: [],
      capacityMins,
      committedMins: d.blockedMins,
      unestimated: 0,
      freeMins: capacityMins - d.blockedMins,
      over: d.blockedMins > capacityMins,
      full: false,
    };
  });

  const index = new Map(built.map((d, i) => [d.date, i]));
  const unplaced: PlannableTask[] = [];

  const put = (day: PlannedDay, task: PlannableTask, booked: boolean) => {
    const late = !booked && task.dueDate !== null && day.date > task.dueDate;
    day.placed.push({
      ...task,
      booked,
      moved: task.dueDate !== null && day.date !== task.dueDate,
      late,
    });
    // A booked task's hours are already in blockedMins. Counting its
    // estimate as well is the double-count this whole field exists for.
    if (!booked) {
      if (task.estimateMins === null) day.unestimated += 1;
      else day.committedMins += task.estimateMins;
    }
    day.freeMins = day.capacityMins - day.committedMins;
    day.over = day.committedMins > day.capacityMins;
    day.full = day.placed.length >= maxPerDay;
  };

  // Booked work goes down first and cannot be moved: the hour is in the
  // calendar, so arguing with it would only make the plan wrong.
  const loose: PlannableTask[] = [];
  for (const task of [...tasks].sort(byDue)) {
    const at = task.bookedOn === null ? undefined : index.get(task.bookedOn);
    if (at === undefined) loose.push(task);
    else put(built[at], task, true);
  }

  /** Does this day have room for the task, ignoring area? */
  const hasRoom = (day: PlannedDay, task: PlannableTask): boolean => {
    if (day.placed.length >= maxPerDay) return false;
    if (day.capacityMins === 0) return false;
    // An empty day takes anything, however big. A task longer than a
    // whole day has to live somewhere, and "unplaced" would be a lie
    // about work that plainly exists.
    if (day.placed.length === 0) return true;
    return (task.estimateMins ?? 0) <= day.freeMins;
  };

  for (const task of loose) {
    // The day it is due is the first choice. With no due date, the
    // start of the horizon, so loose work fills the gaps up front.
    const target = task.dueDate === null ? 0 : (index.get(task.dueDate) ?? 0);
    const from = task.dueDate !== null && task.dueDate < built[0].date ? 0 : target;

    let chosen = -1;
    for (let i = from; i < built.length; i++) {
      if (areaFits(built[i], task) && hasRoom(built[i], task)) { chosen = i; break; }
    }
    // Nothing after it: look back, nearest first. A design task due on
    // a development Wednesday belongs on Tuesday, not nowhere.
    if (chosen === -1) {
      for (let i = from - 1; i >= 0; i--) {
        if (areaFits(built[i], task) && hasRoom(built[i], task)) { chosen = i; break; }
      }
    }
    if (chosen === -1) unplaced.push(task);
    else put(built[chosen], task, false);
  }

  return { days: built, unplaced };
}

/** "6h 30m of 7h" — the sentence the bar is drawing. */
export function loadRatio(day: Pick<PlannedDay, "capacityMins" | "committedMins">): number {
  if (day.capacityMins === 0) return day.committedMins > 0 ? 1 : 0;
  return Math.min(1, day.committedMins / day.capacityMins);
}
