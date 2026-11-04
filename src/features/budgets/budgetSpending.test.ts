import assert from "node:assert/strict";

import test from "node:test";

import { calculateBudgetSpentAmount } from "./budgetSpending";

const budget = {
  id: "budget-1",
  categoryLimits: [{ categoryId: "food" }, { categoryId: "transport" }],
};

test("započítá jen výdaje z kategorií rozpočtu", () => {
  const spent = calculateBudgetSpentAmount(budget, [
    { amount: 300, categoryId: "food", budgetExclusions: [] },
    { amount: 200, categoryId: "transport", budgetExclusions: [] },
    { amount: 999, categoryId: "housing", budgetExclusions: [] },
  ]);

  assert.equal(spent, 500);
});

test("vynechá transakci s výjimkou pro tento rozpočet", () => {
  const spent = calculateBudgetSpentAmount(budget, [
    { amount: 300, categoryId: "food", budgetExclusions: [] },
    {
      amount: 200,
      categoryId: "food",
      budgetExclusions: [{ budgetId: "budget-1" }],
    },
    // Výjimka pro jiný rozpočet se netýká tohoto.
    {
      amount: 50,
      categoryId: "food",
      budgetExclusions: [{ budgetId: "budget-2" }],
    },
  ]);

  assert.equal(spent, 350);
});

test("rozpočet bez kategorií nesleduje žádné transakce", () => {
  const spent = calculateBudgetSpentAmount(
    { id: "budget-1", categoryLimits: [] },
    [{ amount: 300, categoryId: "food", budgetExclusions: [] }],
  );

  assert.equal(spent, 0);
});
