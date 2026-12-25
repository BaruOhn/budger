import assert from "node:assert/strict";
import test from "node:test";

import { buildTrendMonths } from "./trend";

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
