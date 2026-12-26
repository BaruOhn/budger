import assert from "node:assert/strict";
import test from "node:test";

import { monthlyEquivalent, previousYearSamePeriod } from "./context-helpers";

test("pravidelná platba přepočtená na měsíc", () => {
  assert.equal(monthlyEquivalent(1200, "monthly"), 1200);
  assert.equal(monthlyEquivalent(1200, "yearly"), 100);
  assert.equal(monthlyEquivalent(100, "weekly"), 433.33);
  assert.equal(monthlyEquivalent(10, "daily"), 304.17);
});

test("loňské období končí stejným měsícem jako letošek", () => {
  const range = (monthKey: string) => {
    const { gte, lt } = previousYearSamePeriod(monthKey);

    return [gte.toISOString().slice(0, 10), lt.toISOString().slice(0, 10)];
  };

  assert.deepEqual(range("2026-03"), ["2025-01-01", "2025-04-01"]);
  assert.deepEqual(range("2026-01"), ["2025-01-01", "2025-02-01"]);
  assert.deepEqual(range("2026-12"), ["2025-01-01", "2026-01-01"]);
});
