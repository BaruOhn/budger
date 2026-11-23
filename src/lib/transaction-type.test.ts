import assert from "node:assert/strict";

import test from "node:test";

import {
  TRANSACTION_TYPES,
  isTransactionType,
  parseTransactionType,
} from "./transaction-type";

test("příjem a výdaj jsou platné typy", () => {
  for (const type of TRANSACTION_TYPES) {
    assert.equal(isTransactionType(type), true);

    assert.equal(parseTransactionType(type), type);
  }
});

test("jiná hodnota se odmítne", () => {
  for (const value of ["Income", "", "transfer", null, undefined, 1]) {
    assert.equal(isTransactionType(value), false);

    assert.throws(() => parseTransactionType(value), {
      message: `Neplatný typ transakce: ${String(value)}.`,
    });
  }
});
