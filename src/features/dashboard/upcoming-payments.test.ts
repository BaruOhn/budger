import assert from "node:assert/strict";

import test from "node:test";

import { dateOnlyToUtcDate } from "@/lib/date-only";

import { buildUpcomingPayments, type UpcomingPlan } from "./upcoming-payments";

const TODAY = dateOnlyToUtcDate("2026-12-05");

function plan(overrides: Partial<UpcomingPlan> & { id: string }): UpcomingPlan {
  return {
    name: overrides.id,
    amount: 100,
    type: "expense",
    frequency: "monthly",
    anchorDate: dateOnlyToUtcDate("2026-11-10"),
    nextDate: dateOnlyToUtcDate("2026-12-10"),
    endsAt: null,
    categoryIcon: "other" as UpcomingPlan["categoryIcon"],
    categoryColor: "#000000",
    ...overrides,
  };
}

test("termíny od zítřka na 30 dní, seřazené podle data", () => {
  const result = buildUpcomingPayments(
    [
      plan({ id: "najem", nextDate: dateOnlyToUtcDate("2026-12-20") }),
      plan({ id: "netflix", nextDate: dateOnlyToUtcDate("2026-12-08") }),
      // Mimo období (za 30 dní je 4. 1.).
      plan({ id: "pojisteni", nextDate: dateOnlyToUtcDate("2027-01-10") }),
    ],
    TODAY,
  );

  assert.deepEqual(
    result.items.map((item) => [item.planId, item.date]),
    [
      ["netflix", "2026-12-08"],
      ["najem", "2026-12-20"],
    ],
  );
});

test("týdenní platba má v období víc termínů, součty jsou za všechny", () => {
  const result = buildUpcomingPayments(
    [
      plan({
        id: "obedy",
        frequency: "weekly",
        anchorDate: dateOnlyToUtcDate("2026-12-07"),
        nextDate: dateOnlyToUtcDate("2026-12-07"),
        amount: 150,
      }),
      plan({ id: "vyplata", type: "income", amount: 30000 }),
    ],
    TODAY,
  );

  // 7., 14., 21., 28. 12. a 4. 1. = 5 obědů + výplata 10. 12.
  assert.equal(result.totalCount, 6);
  assert.equal(result.items.length, 5);
  assert.equal(result.expenseTotal, 750);
  assert.equal(result.incomeTotal, 30000);
});

test("dnešní termín se nepočítá a datum ukončení se respektuje", () => {
  const result = buildUpcomingPayments(
    [
      plan({ id: "dnes", nextDate: TODAY }),
      plan({
        id: "konci",
        frequency: "weekly",
        anchorDate: dateOnlyToUtcDate("2026-12-07"),
        nextDate: dateOnlyToUtcDate("2026-12-07"),
        endsAt: dateOnlyToUtcDate("2026-12-14"),
      }),
    ],
    TODAY,
  );

  assert.deepEqual(
    result.items.map((item) => [item.planId, item.date]),
    [
      ["konci", "2026-12-07"],
      ["konci", "2026-12-14"],
    ],
  );
});

test("pravidelný vklad je v seznamu, ale má vlastní součet – není to výdaj", () => {
  const result = buildUpcomingPayments(
    [
      plan({ id: "najem", amount: 15000 }),
      plan({ id: "rezerva", type: "deposit", amount: 2000 }),
    ],
    TODAY,
  );

  assert.deepEqual(
    result.items.map((item) => [item.planId, item.type]),
    [
      ["najem", "expense"],
      ["rezerva", "deposit"],
    ],
  );
  assert.equal(result.expenseTotal, 15000);
  assert.equal(result.depositTotal, 2000);
});
