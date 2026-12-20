import assert from "node:assert/strict";

import test from "node:test";

import { utcDateToDateOnly } from "@/lib/date-only";

import { getImportedRecurringSchedule } from "./recurring-schedule";

test("měsíční importovaný výskyt pokračuje až následující měsíc", () => {
  const schedule = getImportedRecurringSchedule(
    "2026-07-15",
    "monthly",
    "2026-07-15",
  );

  assert.equal(utcDateToDateOnly(schedule.anchorDate), "2026-07-15");

  assert.equal(utcDateToDateOnly(schedule.nextDate), "2026-08-15");
});

test("měsíční import zachová kotvu posledního dne", () => {
  const schedule = getImportedRecurringSchedule(
    "2026-01-31",
    "monthly",
    "2026-01-31",
  );

  assert.equal(utcDateToDateOnly(schedule.nextDate), "2026-02-28");
});

test("týdenní import pokračuje za sedm dní", () => {
  const schedule = getImportedRecurringSchedule(
    "2026-07-20",
    "weekly",
    "2026-07-20",
  );

  assert.equal(utcDateToDateOnly(schedule.nextDate), "2026-07-27");
});

test("starší import nedoplňuje termíny až do dneška", () => {
  const schedule = getImportedRecurringSchedule(
    "2026-07-15",
    "monthly",
    "2026-11-04",
  );

  assert.equal(utcDateToDateOnly(schedule.anchorDate), "2026-07-15");

  assert.equal(utcDateToDateOnly(schedule.nextDate), "2026-11-15");
});

test("termín připadající na dnešek se přeskočí", () => {
  const schedule = getImportedRecurringSchedule(
    "2026-10-21",
    "weekly",
    "2026-11-04",
  );

  assert.equal(utcDateToDateOnly(schedule.nextDate), "2026-11-11");
});
