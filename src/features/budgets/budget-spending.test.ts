import assert from "node:assert/strict";
import test from "node:test";

import {
  budgetCountedExpensesWhere,
  budgetTrackedExpensesWhere,
  budgetTracksCategory,
  calculateBudgetSpentAmount,
  sumSpentByCategory,
} from "./budget-spending";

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

test("rozpočet bez kategorií sleduje všechny výdaje kromě výjimek", () => {
  const spent = calculateBudgetSpentAmount(
    { id: "budget-1", categoryLimits: [] },
    [
      { amount: 300, categoryId: "food", budgetExclusions: [] },
      { amount: 200, categoryId: "housing", budgetExclusions: [] },
      {
        amount: 50,
        categoryId: "fun",
        budgetExclusions: [{ budgetId: "budget-1" }],
      },
    ],
  );

  assert.equal(spent, 500);
});

test("rozpočet s kategoriemi sleduje jen ty vybrané", () => {
  assert.equal(budgetTracksCategory(["food"], "food"), true);
  assert.equal(budgetTracksCategory(["food"], "housing"), false);
  assert.equal(budgetTracksCategory([], "housing"), true);
});

test("součet čerpání je přesný na haléře", () => {
  // V desetinných číslech je 0,1 + 0,2 = 0,30000000000000004.
  const spent = calculateBudgetSpentAmount(budget, [
    { amount: 0.1, categoryId: "food", budgetExclusions: [] },
    { amount: 0.2, categoryId: "food", budgetExclusions: [] },
  ]);

  assert.equal(spent, 0.3);
});

test("útrata po kategoriích je přesná na haléře", () => {
  const spent = sumSpentByCategory([
    { amount: 0.1, categoryId: "food" },
    { amount: 0.2, categoryId: "food" },
    { amount: 200, categoryId: "transport" },
  ]);

  assert.deepEqual(
    [...spent],
    [
      ["food", 0.3],
      ["transport", 200],
    ],
  );
});

const scope = {
  id: "budget-1",
  walletId: "wallet-1",
  startDate: new Date("2026-12-01T00:00:00Z"),
  endDate: new Date("2027-01-01T00:00:00Z"),
  categoryLimits: [{ categoryId: "food" }],
};

test("podmínka dotazu sleduje období a kategorie rozpočtu", () => {
  assert.deepEqual(budgetTrackedExpensesWhere(scope), {
    walletId: "wallet-1",
    type: "expense",
    date: { gte: scope.startDate, lt: scope.endDate },
    categoryId: { in: ["food"] },
  });

  // Celkový rozpočet bez kategorií kategorii neomezuje.
  assert.equal(
    "categoryId" in
      budgetTrackedExpensesWhere({ ...scope, categoryLimits: [] }),
    false,
  );
});

test("započítané výdaje navíc vynechají vyřazené z rozpočtu", () => {
  assert.deepEqual(budgetCountedExpensesWhere(scope).budgetExclusions, {
    none: { budgetId: "budget-1" },
  });
});
