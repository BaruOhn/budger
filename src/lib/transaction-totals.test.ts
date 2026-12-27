import assert from "node:assert/strict";
import test from "node:test";

import { amountOfType } from "./transaction-totals";

test("součet typu, chybějící typ je nula", () => {
  const totals = [
    { type: "income", amount: 30000 },
    { type: "expense", amount: 12000.5 },
  ];

  assert.equal(amountOfType(totals, "expense"), 12000.5);
  assert.equal(amountOfType(totals, "deposit"), 0);
  assert.equal(amountOfType([], "income"), 0);
});
