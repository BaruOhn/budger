import assert from "node:assert/strict";

import test from "node:test";

import {
  addDays,
  addMonths,
  clampDate,
  formatCalendarMonth,
  getCalendarWeeks,
  isWithinRange,
  weekdayIndex,
} from "./calendar";

test("posun o dny přes konec měsíce i roku", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  assert.equal(addDays("2026-12-05", 7), "2026-12-12");
});

test("posun o měsíce zkrátí den na konec kratšího měsíce", () => {
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonths("2028-01-31", 1), "2028-02-29");
  assert.equal(addMonths("2026-12-15", 1), "2027-01-15");
  assert.equal(addMonths("2026-03-31", -1), "2026-02-28");
});

test("den v týdnu začíná pondělím", () => {
  assert.equal(weekdayIndex("2026-11-30"), 0); // pondělí
  assert.equal(weekdayIndex("2026-12-05"), 5); // sobota
  assert.equal(weekdayIndex("2026-12-06"), 6); // neděle
});

test("mřížka měsíce má šest týdnů od pondělí", () => {
  const weeks = getCalendarWeeks("2026-12");

  assert.equal(weeks.length, 6);
  assert.ok(weeks.every((week) => week.length === 7));

  // 1. 12. 2026 je úterý – týden začíná pondělím 30. 11.
  assert.deepEqual(weeks[0].slice(0, 2), ["2026-11-30", "2026-12-01"]);
  assert.equal(weeks[5][6], "2027-01-10");
});

test("měsíc začínající pondělím nemá dny předchozího měsíce", () => {
  // 1. 6. 2026 je pondělí.
  assert.equal(getCalendarWeeks("2026-06-15")[0][0], "2026-06-01");
});

test("rozsah a přitažení data do rozsahu", () => {
  assert.equal(isWithinRange("2026-12-05", "2026-12-01", "2026-12-31"), true);
  assert.equal(isWithinRange("2026-11-30", "2026-12-01"), false);
  assert.equal(isWithinRange("2027-01-01", undefined, "2026-12-31"), false);
  assert.equal(isWithinRange("2026-12-05"), true);

  assert.equal(clampDate("2026-11-30", "2026-12-01"), "2026-12-01");
  assert.equal(clampDate("2027-01-01", undefined, "2026-12-31"), "2026-12-31");
  assert.equal(clampDate("2026-12-05", "2026-12-01"), "2026-12-05");
});

test("nadpis měsíce česky", () => {
  assert.equal(formatCalendarMonth("2026-12-05"), "prosinec 2026");
});
