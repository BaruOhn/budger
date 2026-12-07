import assert from "node:assert/strict";

import test from "node:test";

import { savingsMovementSubtitle } from "./savings-display";

test("s poznámkou je v podnadpisu cíl vkladu i výběru", () => {
  assert.equal(
    savingsMovementSubtitle({
      type: "deposit",
      goalName: "Rezerva",
      hasNote: true,
      goalDeleted: false,
    }),
    "Vklad do: Rezerva",
  );
  assert.equal(
    savingsMovementSubtitle({
      type: "withdrawal",
      goalName: "Rezerva",
      hasNote: true,
      goalDeleted: false,
    }),
    "Výběr z: Rezerva",
  );
});

test("bez poznámky je cíl už v nadpisu, podnadpis ho neopakuje", () => {
  assert.equal(
    savingsMovementSubtitle({
      type: "deposit",
      goalName: "Rezerva",
      hasNote: false,
      goalDeleted: false,
    }),
    "Vklad do spoření",
  );
});

test("pohyb smazaného cíle je označený", () => {
  assert.equal(
    savingsMovementSubtitle({
      type: "withdrawal",
      goalName: "Rezerva",
      hasNote: true,
      goalDeleted: true,
    }),
    "Výběr z: Rezerva · smazaný cíl",
  );
});
