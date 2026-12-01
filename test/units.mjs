// No framework: tsc has already type-checked these modules, and what is
// left to prove is behaviour. node --test, and nothing to keep updated.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseLayout, reorder, DEFAULT_LAYOUT } from "../lib/cards.ts";
import {
  startOfDay, weekRange, isoDate, clockTime, dayLabel, daysSince, addDays,
} from "../lib/dates.ts";

test("an empty layout is the default order", () => {
  assert.deepEqual(parseLayout(null), DEFAULT_LAYOUT);
  assert.deepEqual(parseLayout([]), DEFAULT_LAYOUT);
  assert.deepEqual(parseLayout("nonsense"), DEFAULT_LAYOUT);
});

test("a saved order is kept", () => {
  assert.deepEqual(parseLayout(["money", "due"]).slice(0, 2), ["money", "due"]);
});

test("a card added after someone arranged theirs still appears", () => {
  const old = parseLayout(["due", "day"]);
  assert.equal(old.length, DEFAULT_LAYOUT.length);
  for (const id of DEFAULT_LAYOUT) assert.ok(old.includes(id), `${id} is missing`);
});

test("unknown and duplicate ids are dropped", () => {
  const out = parseLayout(["due", "due", "a-card-we-deleted"]);
  assert.equal(out.filter((id) => id === "due").length, 1);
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
