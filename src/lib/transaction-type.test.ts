import assert from "node:assert/strict";
import test from "node:test";

import {
  TRANSACTION_TYPES,
  addsToWallet,
  hasCategory,
  isTransactionType,
  parseTransactionKind,
  parseTransactionType,
  signedForGoal,
  signedForWallet,
  walletAmountTone,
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

test("vklad a výběr nejsou příjem ani výdaj, ale platný typ transakce", () => {
  for (const type of ["deposit", "withdrawal"] as const) {
    assert.equal(isTransactionType(type), false);

    assert.equal(parseTransactionKind(type), type);
  }

  assert.throws(() => parseTransactionKind("transfer"), {
    message: "Neplatný typ transakce: transfer.",
  });
});

test("příjem a výběr ze spoření přidávají volné peníze, výdaj a vklad ubírají", () => {
  assert.equal(addsToWallet("income"), true);
  assert.equal(addsToWallet("withdrawal"), true);
  assert.equal(addsToWallet("expense"), false);
  assert.equal(addsToWallet("deposit"), false);
});

test("vklad volné peníze ubírá a cíli přidává, výběr naopak", () => {
  assert.equal(signedForWallet("income", 100), 100);
  assert.equal(signedForWallet("expense", 100), -100);
  assert.equal(signedForWallet("deposit", 100), -100);
  assert.equal(signedForWallet("withdrawal", 100), 100);

  assert.equal(signedForGoal("deposit", 100), 100);
  assert.equal(signedForGoal("withdrawal", 100), -100);
});

test("vklad a výběr mají v peněžence barvu spoření", () => {
  assert.equal(walletAmountTone("income"), "income");
  assert.equal(walletAmountTone("expense"), "expense");
  assert.equal(walletAmountTone("deposit"), "savings");
  assert.equal(walletAmountTone("withdrawal"), "savings");
});

test("hasCategory propustí jen transakci s kategorií", () => {
  assert.equal(
    hasCategory({ categoryId: "food", category: { name: "Jídlo" } }),
    true,
  );
  assert.equal(hasCategory({ categoryId: null, category: null }), false);
  assert.equal(hasCategory({ categoryId: "food" }), true);
});
