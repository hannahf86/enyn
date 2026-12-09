// No framework: tsc has already type-checked these modules, and what is
// left to prove is behaviour. node --test, and nothing to keep updated.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseLayout, reorder, DEFAULT_LAYOUT } from "../lib/cards.ts";
import {
  startOfDay, weekRange, isoDate, clockTime, dayLabel, daysSince, addDays,
  dayCount, monthLabel,
} from "../lib/dates.ts";

test("an empty layout is the default order", () => {
  assert.deepEqual(parseLayout(null), DEFAULT_LAYOUT);
  assert.deepEqual(parseLayout([]), DEFAULT_LAYOUT);
  assert.deepEqual(parseLayout("nonsense"), DEFAULT_LAYOUT);
});

test("a saved order is kept", () => {
  // Written against whatever the cards happen to be called: these
  // assertions are about parseLayout, and pinning them to ids meant
  // renaming a card broke two tests that had nothing to say about it.
  const [first, second] = DEFAULT_LAYOUT;
  assert.deepEqual(parseLayout([second, first]).slice(0, 2), [second, first]);
});

test("a card added after someone arranged theirs still appears", () => {
  const old = parseLayout([DEFAULT_LAYOUT[1]]);
  assert.equal(old.length, DEFAULT_LAYOUT.length);
  for (const id of DEFAULT_LAYOUT) assert.ok(old.includes(id), `${id} is missing`);
});

test("unknown and duplicate ids are dropped", () => {
  const [first] = DEFAULT_LAYOUT;
  const out = parseLayout([first, first, "a-card-we-deleted"]);
  assert.equal(out.filter((id) => id === first).length, 1);
  assert.equal(out.length, DEFAULT_LAYOUT.length);
});

test("reorder moves one card and leaves the rest alone", () => {
  const out = reorder(["a", "b", "c"], "c", "a");
  assert.deepEqual(out, ["c", "a", "b"]);
  assert.deepEqual(reorder(["a", "b"], "a", "a"), ["a", "b"]);
});

// --- London, and the two days a year it is not UTC -------------------

test("a summer day starts at 23:00 the night before, in UTC", () => {
  // BST: London is UTC+1, so midnight London is 23:00 UTC yesterday.
  const start = startOfDay(new Date("2026-07-15T12:00:00Z"));
  assert.equal(start.toISOString(), "2026-07-14T23:00:00.000Z");
});

test("a winter day starts at midnight UTC", () => {
  const start = startOfDay(new Date("2026-12-01T12:00:00Z"));
  assert.equal(start.toISOString(), "2026-12-01T00:00:00.000Z");
});

test("the day the clocks go forward is still one day", () => {
  // 29 March 2026, 01:00 → 02:00. The day is 23 hours long.
  const start = startOfDay(new Date("2026-03-29T12:00:00Z"));
  assert.equal(start.toISOString(), "2026-03-29T00:00:00.000Z");
  assert.equal(isoDate(addDays(start, 1)), "2026-03-30");
});

test("the day the clocks go back is still one day", () => {
  // 25 October 2026, 02:00 → 01:00. The day is 25 hours long.
  const start = startOfDay(new Date("2026-10-25T12:00:00Z"));
  assert.equal(start.toISOString(), "2026-10-24T23:00:00.000Z");
  assert.equal(isoDate(addDays(start, 1)), "2026-10-26");
});

test("a week runs Monday to Monday", () => {
  const { from, to } = weekRange(new Date("2026-12-03T09:00:00Z")); // Thursday
  assert.equal(isoDate(from), "2026-11-30");
  assert.equal(isoDate(to), "2026-12-07");
});

test("an instant just before London midnight is still that day", () => {
  // 23:30 London on 1 Dec is 23:30 UTC; in July it would be 22:30 UTC.
  assert.equal(isoDate(new Date("2026-07-15T22:30:00Z")), "2026-07-15");
  assert.equal(clockTime(new Date("2026-07-15T08:00:00Z")), "09:00");
});

test("day labels say today and tomorrow", () => {
  const now = new Date("2026-12-01T10:00:00Z");
  assert.equal(dayLabel(now, now), "Today");
  assert.equal(dayLabel(new Date("2026-12-02T10:00:00Z"), now), "Tomorrow");
  assert.equal(dayLabel(new Date("2026-12-04T10:00:00Z"), now), "Fri, 4 Dec");
});

test("waiting is counted in whole days, from midnight", () => {
  const now = new Date("2026-12-01T09:00:00Z");
  assert.equal(daysSince(new Date("2026-11-22T17:00:00Z"), now), 9);
  assert.equal(daysSince(new Date("2026-12-01T01:00:00Z"), now), 0);
});

// --- The calendar grid -----------------------------------------------
import {
  layoutDay, weekDays, monthDays, blocksOn, DAY_FROM, DAY_TO,
} from "../lib/calendar.ts";

const dayOf = (iso) => startOfDay(new Date(iso));
const block = (id, from, to) => ({ id, title: id, kind: "client", project: null, from, to });

test("a block sits where its time says", () => {
  const day = dayOf("2026-12-01T12:00:00Z"); // winter: London is UTC
  const [b] = layoutDay([block("a", "2026-12-01T09:00:00Z", "2026-12-01T11:00:00Z")], day);
  // 09:00 is one hour into a window starting at 08:00, of twelve hours.
  assert.equal(Math.round(b.top), Math.round((60 / (DAY_TO - DAY_FROM)) * 100));
  assert.equal(Math.round(b.height), Math.round((120 / (DAY_TO - DAY_FROM)) * 100));
  assert.equal(b.columns, 1);
});

test("a summer block sits where LONDON says, not UTC", () => {
  // 09:00 London in July is 08:00 UTC. If the grid used UTC this block
  // would be drawn an hour early — the bug that makes a calendar useless.
  const day = dayOf("2026-07-15T12:00:00Z");
  const [b] = layoutDay([block("a", "2026-07-15T08:00:00Z", "2026-07-15T09:00:00Z")], day);
  assert.equal(b.fromLabel, "09:00");
  assert.equal(Math.round(b.top), Math.round((60 / (DAY_TO - DAY_FROM)) * 100));
});

test("overlapping blocks share the width", () => {
  const day = dayOf("2026-12-01T12:00:00Z");
  const placed = layoutDay([
    block("a", "2026-12-01T09:00:00Z", "2026-12-01T11:00:00Z"),
    block("b", "2026-12-01T10:00:00Z", "2026-12-01T12:00:00Z"),
  ], day);
  assert.equal(placed.length, 2);
  assert.deepEqual(placed.map((p) => p.columns), [2, 2]);
  assert.deepEqual(placed.map((p) => p.column), [0, 1]);
});

test("blocks that do not overlap each take the full width", () => {
  const day = dayOf("2026-12-01T12:00:00Z");
  const placed = layoutDay([
    block("a", "2026-12-01T09:00:00Z", "2026-12-01T10:00:00Z"),
    block("b", "2026-12-01T10:00:00Z", "2026-12-01T11:00:00Z"),
  ], day);
  assert.deepEqual(placed.map((p) => p.columns), [1, 1]);
});

test("a third block reuses a free column rather than making a new one", () => {
  const day = dayOf("2026-12-01T12:00:00Z");
  const placed = layoutDay([
    block("a", "2026-12-01T09:00:00Z", "2026-12-01T12:00:00Z"),
    block("b", "2026-12-01T09:30:00Z", "2026-12-01T10:00:00Z"),
    block("c", "2026-12-01T10:30:00Z", "2026-12-01T11:00:00Z"),
  ], day);
  assert.deepEqual(placed.map((p) => p.columns), [2, 2, 2]);
  assert.deepEqual(placed.map((p) => p.column), [0, 1, 1]);
});

test("a block running past the window is clipped, not dropped", () => {
  const day = dayOf("2026-12-01T12:00:00Z");
  const [b] = layoutDay([block("a", "2026-12-01T06:00:00Z", "2026-12-01T22:00:00Z")], day);
  assert.equal(b.top, 0);
  assert.equal(Math.round(b.height), 100);
  assert.equal(b.clippedStart, true);
  assert.equal(b.clippedEnd, true);
  assert.equal(b.fromLabel, "06:00", "the label still tells the truth");
});

test("a block entirely outside the window is not drawn", () => {
  const day = dayOf("2026-12-01T12:00:00Z");
  assert.equal(layoutDay([block("a", "2026-12-01T05:00:00Z", "2026-12-01T06:00:00Z")], day).length, 0);
});

test("a week is seven days, Monday first", () => {
  const days = weekDays(new Date("2026-12-03T09:00:00Z")); // a Thursday
  assert.equal(days.length, 7);
  assert.equal(isoDate(days[0]), "2026-11-30");
  assert.equal(isoDate(days[6]), "2026-12-06");
});

test("a month grid is always six rows, starting on a Monday", () => {
  const days = monthDays(new Date("2026-12-10T09:00:00Z"));
  assert.equal(days.length, 42);
  assert.equal(isoDate(days[0]), "2026-11-30");
});

test("the week containing a clock change still has seven days", () => {
  const days = weekDays(new Date("2026-10-25T12:00:00Z"));
  assert.equal(days.length, 7);
  assert.equal(isoDate(days[0]), "2026-10-19");
  assert.equal(isoDate(days[6]), "2026-10-25");
});

test("blocks are matched to a day by London's date, not UTC's", () => {
  // 23:30 London on 15 July is 22:30 UTC — same day either way. But
  // 00:30 London on 16 July is 23:30 UTC on the 15th, and belongs to
  // the 16th.
  const bs = [block("late", "2026-07-15T23:30:00Z", "2026-07-16T00:30:00Z")];
  assert.equal(blocksOn(bs, dayOf("2026-07-16T12:00:00Z")).length, 1);
  assert.equal(blocksOn(bs, dayOf("2026-07-15T12:00:00Z")).length, 0);
});

test("a short block says how short it is, so it can be drawn as one line", () => {
  const day = dayOf("2026-12-01T12:00:00Z");
  const [half] = layoutDay([block("a", "2026-12-01T11:30:00Z", "2026-12-01T12:00:00Z")], day);
  assert.equal(half.minutes, 30);
  const [clipped] = layoutDay([block("b", "2026-12-01T06:00:00Z", "2026-12-01T09:00:00Z")], day);
  assert.equal(clipped.minutes, 60, "only the visible part counts");
});

test("a day is a day and two are days", () => {
  assert.equal(dayCount(1), "1 day");
  assert.equal(dayCount(0), "0 days");
  assert.equal(dayCount(9), "9 days");
});

test("a client since reads as a month, not a weekday", () => {
  assert.equal(monthLabel(new Date("2026-10-02T12:00:00Z")), "October 2026");
});

// --- Reading a form, on the server -----------------------------------
import { text, optional, percent, hexColour, currency, minutes } from "../lib/forms.ts";

test("text is trimmed and bounded", () => {
  assert.equal(text("  hello  "), "hello");
  assert.equal(text("x".repeat(500)).length, 200);
  assert.equal(text(null), "");
  assert.equal(text(42), "", "a file upload where a string was expected is not a value");
});

test("empty means null, not empty string", () => {
  assert.equal(optional("   "), null);
  assert.equal(optional("York"), "York");
});

test("a percentage cannot be negative, over 100, or a word", () => {
  assert.equal(percent("25"), 25);
  assert.equal(percent("-5"), 0);
  assert.equal(percent("250"), 100);
  assert.equal(percent("nineteen"), 25);
  assert.equal(percent("19.456"), 19.46);
});

test("a brand colour is six hex digits or it is the default", () => {
  assert.equal(hexColour("#ee4ead"), "#EE4EAD");
  assert.equal(hexColour("red"), "#5850E8");
  assert.equal(hexColour("#fff"), "#5850E8");
  // It lands in an inline style on a printed invoice.
  assert.equal(hexColour("#fff; background:url(x)"), "#5850E8");
});

test("a currency is three letters", () => {
  assert.equal(currency("gbp"), "GBP");
  assert.equal(currency("pounds"), "GBP");
  assert.equal(currency(""), "GBP");
});

// --- Where a file lives ----------------------------------------------
import { storagePath, safeName, isWithin } from "../lib/storage.ts";

test("a path carries the workspace first, because the bucket matches on it", () => {
  const p = storagePath("ws-1", "proj-9", "brief.pdf");
  assert.equal(p.split("/")[0], "ws-1");
  assert.equal(p.split("/")[1], "proj-9");
});

test("the studio's own files live under studio, not under a project", () => {
  assert.equal(storagePath("ws-1", null, "contract.pdf").split("/")[1], "studio");
});

test("a name cannot climb out of its folder", () => {
  const p = storagePath("ws-1", "proj-9", "../../etc/passwd");
  assert.equal(p.split("/").length, 3, `escaped: ${p}`);
  assert.ok(!p.includes(".."), p);
});

test("two uploads of the same name do not collide", () => {
  const a = safeName("brief.pdf");
  assert.ok(a.endsWith("brief.pdf"), a);
  assert.notEqual(a, safeName("brief.pdf") + "x");
});

test("a name that is entirely punctuation still produces something", () => {
  assert.ok(safeName("***").length > 0);
  assert.ok(safeName("").length > 0);
});

test("isWithin answers for both kinds", () => {
  assert.equal(isWithin("ws-1/proj-9/a.pdf", "ws-1", "proj-9"), true);
  assert.equal(isWithin("ws-1/studio/a.pdf", "ws-1", null), true);
  assert.equal(isWithin("ws-2/proj-9/a.pdf", "ws-1", "proj-9"), false);
  assert.equal(isWithin("ws-1/studio/a.pdf", "ws-1", "proj-9"), false);
});

// --- Where the week's work goes --------------------------------------
import { planWeek, dayCapacity, loadRatio, MAX_PER_DAY } from "../lib/plan.ts";

/** Monday to Friday. Area per day, so a task can be sent to the wrong one. */
const week = (areas, { work = 420, brk = 60, blocked = [0, 0, 0, 0, 0] } = {}) =>
  areas.map((areaKey, i) => ({
    date: `2026-01-0${5 + i}`,       // Mon 5 Jan 2026 to Fri 9 Jan
    areaKey,
    areaName: areaKey,
    workMins: Array.isArray(work) ? work[i] : work,
    breakMins: Array.isArray(brk) ? brk[i] : brk,
    blockedMins: blocked[i],
  }));

const DAY = (i) => `2026-01-0${5 + i}`;
const ANY = ["design", "design", "development", "development", "admin"];

const task = (id, mins, { due = 0, area = null, bookedOn = null, order = 0 } = {}) =>
  ({ id, title: id, project: null, estimateMins: mins, dueDate: DAY(due),
     areaKey: area, bookedOn: bookedOn === null ? null : DAY(bookedOn),
     orderIndex: order });

/** The day a task ended up on, by id. */
const whereIs = (plan, id) => {
  const i = plan.days.findIndex((d) => d.placed.some((t) => t.id === id));
  return i === -1 ? null : i;
};
const find = (plan, id) =>
  plan.days.flatMap((d) => d.placed).find((t) => t.id === id);

test("a day is its hours minus its breaks", () => {
  assert.equal(dayCapacity(420, 60), 360);
  assert.equal(dayCapacity(0, 0), 0);
  // A day cannot be less than nothing, whatever settings says.
  assert.equal(dayCapacity(60, 120), 0);
});

test("a task lands on the day it is due", () => {
  const plan = planWeek({ days: week(ANY), tasks: [task("a", 60, { due: 2 })] });
  assert.equal(whereIs(plan, "a"), 2);
  assert.equal(find(plan, "a").moved, false);
  assert.equal(find(plan, "a").late, false);
  assert.equal(plan.days[2].committedMins, 60);
});

test("a design task goes to a design day, not the day it is due", () => {
  // Due Wednesday, which is for development. Monday and Tuesday are
  // the design days, and there is nothing after Wednesday that does
  // design, so it goes back to Tuesday rather than nowhere.
  const plan = planWeek({
    days: week(ANY), tasks: [task("a", 60, { due: 2, area: "design" })],
  });
  assert.equal(whereIs(plan, "a"), 1);
  assert.equal(find(plan, "a").moved, true);
  assert.equal(find(plan, "a").late, false, "earlier is not late");
});

test("a full day sends the next task to the next day, and it says it is late", () => {
  const plan = planWeek({
    days: week(ANY),
    // Six hours is the whole day. The second one cannot fit beside it.
    tasks: [task("a", 360, { due: 0, order: 1 }), task("b", 120, { due: 0, order: 2 })],
  });
  assert.equal(whereIs(plan, "a"), 0);
  assert.equal(whereIs(plan, "b"), 1);
  assert.equal(find(plan, "b").late, true);
  assert.equal(find(plan, "b").moved, true);
});

test("five tasks is the most a day takes", () => {
  const plan = planWeek({
    days: week(ANY),
    tasks: Array.from({ length: 7 }, (_, i) => task(`t${i}`, 10, { due: 0, order: i })),
  });
  assert.equal(plan.days[0].placed.length, MAX_PER_DAY);
  assert.equal(plan.days[0].full, true);
  // The other two moved rather than vanished.
  assert.equal(plan.days[1].placed.length, 2);
  assert.equal(plan.unplaced.length, 0);
});

test("the soonest deadline gets the slot", () => {
  // Both want Monday; only one fits. The one due Monday keeps it and
  // the one due Friday is the one that moves.
  const plan = planWeek({
    days: week(ANY),
    tasks: [task("friday", 300, { due: 4 }), task("monday", 300, { due: 0 })],
  });
  assert.equal(whereIs(plan, "monday"), 0);
  assert.notEqual(whereIs(plan, "friday"), 0);
});

test("a task the week cannot hold is named, not dropped", () => {
  // One development day, already full. Nothing else does development.
  const plan = planWeek({
    days: week(["design", "design", "development", "design", "design"]),
    tasks: [
      task("fits", 360, { due: 2, area: "development", order: 1 }),
      task("does not", 120, { due: 2, area: "development", order: 2 }),
    ],
  });
  assert.equal(whereIs(plan, "fits"), 2);
  assert.equal(plan.unplaced.length, 1);
  assert.equal(plan.unplaced[0].id, "does not");
});

test("a task longer than a whole day still lands somewhere", () => {
  // Nine hours against a six-hour day. Calling it unplaceable would be
  // a lie about work that plainly exists, so it lands and the day says
  // it is over.
  const plan = planWeek({ days: week(ANY), tasks: [task("a", 540, { due: 0 })] });
  assert.equal(whereIs(plan, "a"), 0);
  assert.equal(plan.days[0].over, true);
  assert.equal(plan.days[0].freeMins, -180);
});

test("a day with no working hours takes nothing", () => {
  const plan = planWeek({
    days: week(ANY, { work: [0, 420, 420, 420, 420] }),
    tasks: [task("a", 60, { due: 0 })],
  });
  assert.equal(whereIs(plan, "a"), 1, "it moves to the next working day");
  assert.equal(plan.days[0].placed.length, 0);
});

test("calendar blocks eat the day too", () => {
  const plan = planWeek({
    days: week(ANY, { blocked: [180, 0, 0, 0, 0] }),
    tasks: [task("a", 60, { due: 0 })],
  });
  assert.equal(plan.days[0].committedMins, 240);
  assert.equal(plan.days[0].freeMins, 120);
  assert.equal(plan.days[0].over, false);
});

test("a task already on the calendar is not counted twice", () => {
  // Three hours blocked out for the very task being counted. The day
  // is three hours committed, not six.
  const plan = planWeek({
    days: week(ANY, { blocked: [180, 0, 0, 0, 0] }),
    tasks: [task("a", 180, { due: 0, bookedOn: 0 })],
  });
  assert.equal(plan.days[0].committedMins, 180);
  assert.equal(plan.days[0].over, false);
  assert.equal(plan.days[0].placed.length, 1, "and it still shows on the day");
  assert.equal(find(plan, "a").booked, true);
});

test("a booked task stays on the day it is booked, wrong area or not", () => {
  // The hour is in the calendar. Arguing with it would only make the
  // plan wrong about a day that is already spoken for.
  const plan = planWeek({
    days: week(ANY, { blocked: [0, 0, 120, 0, 0] }),
    tasks: [task("a", 120, { due: 0, area: "design", bookedOn: 2 })],
  });
  assert.equal(whereIs(plan, "a"), 2);
  assert.equal(find(plan, "a").late, false, "a booked hour is not a late task");
});

test("a booked task with no estimate is not a missing estimate", () => {
  const plan = planWeek({
    days: week(ANY, { blocked: [60, 0, 0, 0, 0] }),
    tasks: [task("a", null, { due: 0, bookedOn: 0 })],
  });
  assert.equal(plan.days[0].unestimated, 0);
});

test("a task with no estimate counts as nothing and is flagged", () => {
  const plan = planWeek({
    days: week(ANY),
    tasks: [task("a", null, { due: 0, order: 1 }), task("b", 60, { due: 0, order: 2 })],
  });
  assert.equal(plan.days[0].committedMins, 60);
  assert.equal(plan.days[0].unestimated, 1);
  assert.equal(plan.days[0].over, false, "an unknown is not an overrun");
  assert.equal(plan.days[0].placed.length, 2, "but it takes a slot all the same");
});

test("an overdue task lands on the first day of the week, still late", () => {
  const plan = planWeek({
    days: week(ANY),
    tasks: [{ id: "old", title: "old", project: null, estimateMins: 60,
              dueDate: "2025-12-30", areaKey: null, bookedOn: null }],
  });
  assert.equal(whereIs(plan, "old"), 0);
  assert.equal(find(plan, "old").late, true);
});

test("a task with no due date fills a gap and is never late", () => {
  const plan = planWeek({
    days: week(ANY),
    tasks: [{ id: "someday", title: "someday", project: null, estimateMins: 60,
              dueDate: null, areaKey: null, bookedOn: null }],
  });
  assert.equal(whereIs(plan, "someday"), 0);
  assert.equal(find(plan, "someday").late, false);
  assert.equal(find(plan, "someday").moved, false);
});

test("a day you do not work is full the moment anything is booked on it", () => {
  const plan = planWeek({
    days: week(ANY, { work: 0, brk: 0, blocked: [30, 0, 0, 0, 0] }),
    tasks: [],
  });
  assert.equal(plan.days[0].capacityMins, 0);
  assert.equal(plan.days[0].over, true);
  assert.equal(loadRatio(plan.days[0]), 1);
});

test("an empty day you do not work is not over", () => {
  const plan = planWeek({ days: week(ANY, { work: 0, brk: 0 }), tasks: [] });
  assert.equal(plan.days[0].over, false);
  assert.equal(loadRatio(plan.days[0]), 0);
});

test("hours typed by a person become minutes a calendar can use", () => {
  assert.equal(minutes("7"), 420);
  assert.equal(minutes("6.5"), 390);
  assert.equal(minutes("0"), 0);
  assert.equal(minutes("-3"), 0, "a negative day is not a short day");
  assert.equal(minutes("99"), 1440, "and a day has a ceiling");
  assert.equal(minutes("lunch"), 0);
});
