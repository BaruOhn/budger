import assert from "node:assert/strict";
import test from "node:test";

import { findEligibleBudgets } from "./eligible-budgets";

const BUDGETS = [
  { id: "food", month: "2026-12", categoryIds: ["jidlo"] },
  { id: "all", month: "2026-12", categoryIds: [] },
  { id: "november", month: "2026-11", categoryIds: [] },
];

const ids = (budgets: { id: string }[]) => budgets.map((budget) => budget.id);

test("výdaj patří do rozpočtů svého měsíce, které sledují jeho kategorii", () => {
  assert.deepEqual(
    ids(
      findEligibleBudgets(BUDGETS, {
        type: "expense",
        date: "2026-12-05",
        categoryId: "jidlo",
      }),
    ),
    ["food", "all"],
  );

  assert.deepEqual(
    ids(
      findEligibleBudgets(BUDGETS, {
        type: "expense",
        date: "2026-12-05",
        categoryId: "doprava",
      }),
    ),
    ["all"],
  );
});

test("příjem, chybějící kategorie nebo neplatné datum nepatří nikam", () => {
  for (const transaction of [
    { type: "income" as const, date: "2026-12-05", categoryId: "jidlo" },
    { type: "expense" as const, date: "2026-12-05", categoryId: "" },
    { type: "expense" as const, date: "", categoryId: "jidlo" },
  ]) {
    assert.deepEqual(findEligibleBudgets(BUDGETS, transaction), []);
  }
});
