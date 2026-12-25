import assert from "node:assert/strict";
import test from "node:test";

import { buildMonthTotals } from "./month-totals";

test("bilance bez spoření, odloženo zvlášť, měsíc bez transakcí má nuly", () => {
  assert.deepEqual(
    buildMonthTotals(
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
      { month: "2026-12", income: 0, expenses: 0, balance: 0, saved: 0 },
    ],
  );
});

test("součty zaokrouhlené na haléře, jiný měsíc se nepočítá", () => {
  assert.deepEqual(
    buildMonthTotals(
      ["2026-11"],
      [
        { month: "2026-11", type: "expense", amount: 0.2 },
        { month: "2026-11", type: "expense", amount: 0.1 },
        { month: "2026-10", type: "income", amount: 99999 },
      ],
    ),
    [{ month: "2026-11", income: 0, expenses: 0.3, balance: -0.3, saved: 0 }],
  );
});
