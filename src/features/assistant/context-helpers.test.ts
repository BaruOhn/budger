import assert from "node:assert/strict";

import test from "node:test";

import { buildMonthlyHistory, monthlyEquivalent } from "./context-helpers";

test("pravidelná platba přepočtená na měsíc", () => {
  assert.equal(monthlyEquivalent(1200, "monthly"), 1200);
  assert.equal(monthlyEquivalent(1200, "yearly"), 100);
  assert.equal(monthlyEquivalent(100, "weekly"), 433.33);
  assert.equal(monthlyEquivalent(10, "daily"), 304.17);
});

test("souhrn po měsících: bilance bez spoření, odloženo zvlášť", () => {
  assert.deepEqual(
    buildMonthlyHistory(
      ["2026-11", "2026-12"],
      [
        { month: "2026-11", type: "income", amount: 30000 },
        { month: "2026-11", type: "expense", amount: 12000.5 },
        { month: "2026-11", type: "deposit", amount: 5000 },
        { month: "2026-11", type: "withdrawal", amount: 1000 },
      ],
    ),
    [
      {
        month: "2026-11",
        income: 30000,
        expenses: 12000.5,
        balance: 17999.5,
        saved: 4000,
      },
      // Měsíc bez transakcí má nuly.
      { month: "2026-12", income: 0, expenses: 0, balance: 0, saved: 0 },
    ],
  );
});
