import assert from "node:assert/strict";

import test from "node:test";

import { sumWalletBalances } from "./balance";

test("zůstatek je součet příjmů minus součet výdajů", () => {
  const balances = sumWalletBalances([
    { walletId: "a", type: "income", amount: 40_000 },
    { walletId: "a", type: "expense", amount: 13_500 },
  ]);

  assert.equal(balances.get("a"), 26_500);
});

test("peněženky se počítají odděleně", () => {
  const balances = sumWalletBalances([
    { walletId: "a", type: "income", amount: 100 },
    { walletId: "b", type: "expense", amount: 30 },
    { walletId: "b", type: "income", amount: 10 },
  ]);

  assert.equal(balances.get("a"), 100);
  assert.equal(balances.get("b"), -20);
});

test("peněženka bez transakcí v mapě chybí", () => {
  const balances = sumWalletBalances([
    { walletId: "a", type: "income", amount: 100 },
  ]);

  assert.equal(balances.has("b"), false);
});
