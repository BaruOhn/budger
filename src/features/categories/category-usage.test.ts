import assert from "node:assert/strict";
import test from "node:test";

import { describeCategoryUsage, toCategoryUsage } from "./category-usage";

test("popis použití kategorie: jen nenulové části", () => {
  assert.equal(
    describeCategoryUsage({
      transactions: 12,
      recurringTransactions: 1,
      activeRecurringTransactions: 1,
      budgetLimits: 3,
      total: 16,
    }),
    "12 transakcí · 1 pravidelná platba · 3 rozpočty",
  );

  assert.equal(
    describeCategoryUsage({
      transactions: 0,
      recurringTransactions: 0,
      activeRecurringTransactions: 0,
      budgetLimits: 2,
      total: 2,
    }),
    "2 rozpočty",
  );

  assert.equal(
    describeCategoryUsage({
      transactions: 0,
      recurringTransactions: 0,
      activeRecurringTransactions: 0,
      budgetLimits: 0,
      total: 0,
    }),
    "Zatím nepoužitá",
  );
});

test("aktivní pravidelné platby se do součtu nepřičítají podruhé", () => {
  assert.equal(
    toCategoryUsage({
      transactions: 2,
      recurringTransactions: 3,
      activeRecurringTransactions: 2,
      budgetLimits: 1,
    }).total,
    6,
  );
});
