import assert from "node:assert/strict";

import test, { describe, it } from "node:test";

import {
  buildTrendMonths,
  getEffectiveTrendMonthCount,
  getTrailingMonthKeys,
  getTrendEndMonth,
  monthKeyToUtcStart,
  shiftMonthKey,
} from "./trend";

test("posledních 6 měsíců končí zadaným měsícem i přes přelom roku", () => {
  assert.deepEqual(getTrailingMonthKeys("2026-02", 6), [
    "2025-09",
    "2025-10",
    "2025-11",
    "2025-12",
    "2026-01",
    "2026-02",
  ]);

  assert.equal(getTrailingMonthKeys("2026-11", 12)[0], "2025-12");
});

test("začátek měsíce je půlnoc UTC", () => {
  assert.equal(
    monthKeyToUtcStart("2025-12").toISOString(),
    "2025-12-01T00:00:00.000Z",
  );
});

test("měsíc bez transakcí má nuly, bilance je příjmy minus výdaje", () => {
  const months = buildTrendMonths(
    ["2026-09", "2026-10", "2026-11"],
    [
      { month: "2026-10", type: "income", amount: 5000 },
      { month: "2026-10", type: "expense", amount: 1200.1 },
      { month: "2026-11", type: "expense", amount: 0.2 },
      { month: "2026-11", type: "expense", amount: 0.1 },
    ],
  );

  assert.deepEqual(months, [
    { month: "2026-09", income: 0, expenses: 0, balance: 0 },
    { month: "2026-10", income: 5000, expenses: 1200.1, balance: 3799.9 },
    { month: "2026-11", income: 0, expenses: 0.3, balance: -0.3 },
  ]);
});

test("posun měsíce přes přelom roku", () => {
  assert.equal(shiftMonthKey("2026-12", 1), "2027-01");
  assert.equal(shiftMonthKey("2026-01", -1), "2025-12");
});

test("starší vybraný měsíc mimo 6 měsíců: výchozí období grafu je 12", () => {
  const months = buildTrendMonths(getTrailingMonthKeys("2026-11", 12), []);

  assert.equal(getEffectiveTrendMonthCount(months, "2026-10", 6), 6);
  assert.equal(getEffectiveTrendMonthCount(months, "2026-03", 6), 12);
  assert.equal(getEffectiveTrendMonthCount(months, "2026-03", 12), 12);
});

describe("getTrendEndMonth", () => {
  it("posledních 12 měsíců: graf končí aktuálním měsícem", () => {
    assert.equal(getTrendEndMonth("2026-12", "2026-12"), "2026-12");
    assert.equal(getTrendEndMonth("2026-01", "2026-12"), "2026-12");
  });

  it("starší měsíc: graf končí jím", () => {
    assert.equal(getTrendEndMonth("2025-12", "2026-12"), "2025-12");
    assert.equal(getTrendEndMonth("2025-05", "2026-12"), "2025-05");
  });
});
