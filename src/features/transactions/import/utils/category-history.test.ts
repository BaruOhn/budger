import assert from "node:assert/strict";
import test from "node:test";

import { historyKey } from "./auto-categorize";
import {
  buildImportTagHistory,
  buildImportTargetHistory,
  type PastTransaction,
} from "./category-history";

function past(
  overrides: Partial<PastTransaction> & Pick<PastTransaction, "note">,
): PastTransaction {
  return {
    type: "expense",
    categoryId: null,
    savingsGoalId: null,
    date: new Date("2026-11-01T00:00:00Z"),
    ...overrides,
  };
}

test("zařazení: vyhraje nejčastější kategorie, čísla v poznámce nevadí", () => {
  const history = buildImportTargetHistory([
    past({ note: "Lidl 1234", categoryId: "food" }),
    past({ note: "Lidl 5678", categoryId: "food" }),
    past({ note: "Lidl", categoryId: "home" }),
  ]);

  assert.deepEqual(history.get(historyKey("expense", "Lidl")), {
    categoryId: "food",
    savingsGoalId: null,
  });
});

test("zařazení: při stejném počtu vyhraje naposledy použité", () => {
  const history = buildImportTargetHistory([
    past({
      note: "Netflix",
      categoryId: "fun",
      date: new Date("2026-12-01T00:00:00Z"),
    }),
    past({
      note: "Netflix",
      categoryId: "subscriptions",
      date: new Date("2026-10-01T00:00:00Z"),
    }),
  ]);

  assert.equal(
    history.get(historyKey("expense", "Netflix"))?.categoryId,
    "fun",
  );
});

test("zařazení: vklad do spoření se učí jako odchozí platba do cíle", () => {
  const history = buildImportTargetHistory([
    past({ type: "deposit", note: "Spořicí účet", savingsGoalId: "goal-1" }),
  ]);

  assert.deepEqual(history.get(historyKey("expense", "Spořicí účet")), {
    categoryId: null,
    savingsGoalId: "goal-1",
  });
  assert.equal(history.get(historyKey("income", "Spořicí účet")), undefined);
});

test("zařazení: transakce bez poznámky nebo bez zařazení se ignoruje", () => {
  const history = buildImportTargetHistory([
    past({ note: null, categoryId: "food" }),
    past({ note: "Lidl" }),
  ]);

  assert.equal(history.size, 0);
});

test("štítky: navrhne jen štítek, který měla víc než polovina plateb", () => {
  const history = buildImportTagHistory(
    [
      { type: "expense", note: "Lidl", tagIds: ["family", "trip"] },
      { type: "expense", note: "Lidl", tagIds: ["family"] },
      { type: "expense", note: "Lidl", tagIds: [] },
    ],
    new Set(["family", "trip"]),
  );

  assert.deepEqual(history.get(historyKey("expense", "Lidl")), ["family"]);
});

test("štítky: archivovaný štítek a pohyby spoření vynechá", () => {
  const history = buildImportTagHistory(
    [
      { type: "expense", note: "Lidl", tagIds: ["archived"] },
      { type: "deposit", note: "Spořicí účet", tagIds: ["family"] },
    ],
    new Set(["family"]),
  );

  assert.equal(history.size, 0);
});
