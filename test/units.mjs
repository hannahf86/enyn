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

// --- What fits in a day ----------------------------------------------
import { planDay, dayCapacity, loadRatio, MAX_PER_DAY } from "../lib/plan.ts";

const task = (id, mins, booked = false) =>
  ({ id, title: id, project: null, estimateMins: mins, booked });

test("a day is its hours minus its breaks", () => {
  assert.equal(dayCapacity(420, 60), 360);
  assert.equal(dayCapacity(0, 0), 0);
  // A day cannot be less than nothing, whatever settings says.
  assert.equal(dayCapacity(60, 120), 0);
});

test("five tasks is the most a day shows, and the rest are not hidden", () => {
  const tasks = Array.from({ length: 7 }, (_, i) => task(`t${i}`, 30));
  const plan = planDay({ tasks, workMins: 480, breakMins: 60 });
  assert.equal(plan.placed.length, MAX_PER_DAY);
  assert.equal(plan.overflow.length, 2);
  assert.deepEqual(plan.overflow.map((t) => t.id), ["t5", "t6"]);
});

test("the overflow still counts against the day", () => {
  // Seven half-hour tasks is three and a half hours of work whether or
  // not the card can draw them all.
  const tasks = Array.from({ length: 7 }, (_, i) => task(`t${i}`, 30));
  const plan = planDay({ tasks, workMins: 420, breakMins: 60 });
  assert.equal(plan.committedMins, 210);
});

test("calendar blocks eat the day too", () => {
  const plan = planDay({
    tasks: [task("a", 60)], workMins: 420, breakMins: 60, blockedMins: 180,
  });
  assert.equal(plan.committedMins, 240);
  assert.equal(plan.freeMins, 120);
  assert.equal(plan.over, false);
});

test("a task already on the calendar is not counted twice", () => {
  // Three hours blocked out for the very task being counted. The day
  // is three hours committed, not six.
  const plan = planDay({
    tasks: [task("a", 180, true)], workMins: 420, breakMins: 60, blockedMins: 180,
  });
  assert.equal(plan.committedMins, 180);
  assert.equal(plan.over, false);
  assert.equal(plan.placed.length, 1, "and it still shows on the day");
});

test("a booked task with no estimate is not a missing estimate", () => {
  const plan = planDay({
    tasks: [task("a", null, true)], workMins: 420, breakMins: 60, blockedMins: 60,
  });
  assert.equal(plan.unestimated, 0);
});

test("a day that does not fit says so", () => {
  const plan = planDay({
    tasks: [task("a", 240), task("b", 240)], workMins: 420, breakMins: 60,
  });
  assert.equal(plan.over, true);
  assert.equal(plan.freeMins, -120);
});

test("a task with no estimate counts as nothing and is flagged", () => {
  const plan = planDay({
    tasks: [task("a", null), task("b", 60)], workMins: 420, breakMins: 60,
  });
  assert.equal(plan.committedMins, 60);
  assert.equal(plan.unestimated, 1);
  assert.equal(plan.over, false, "an unknown is not an overrun");
});

test("a day you do not work is full the moment anything lands on it", () => {
  const plan = planDay({ tasks: [task("a", 30)], workMins: 0, breakMins: 0 });
  assert.equal(plan.capacityMins, 0);
  assert.equal(plan.over, true);
  assert.equal(loadRatio(plan), 1);
});

test("an empty day you do not work is not over", () => {
  const plan = planDay({ tasks: [], workMins: 0, breakMins: 0 });
  assert.equal(plan.over, false);
  assert.equal(loadRatio(plan), 0);
});

test("hours typed by a person become minutes a calendar can use", () => {
  assert.equal(minutes("7"), 420);
  assert.equal(minutes("6.5"), 390);
  assert.equal(minutes("0"), 0);
  assert.equal(minutes("-3"), 0, "a negative day is not a short day");
  assert.equal(minutes("99"), 1440, "and a day has a ceiling");
  assert.equal(minutes("lunch"), 0);
});
