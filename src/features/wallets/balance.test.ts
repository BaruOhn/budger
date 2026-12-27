import assert from "node:assert/strict";
import test from "node:test";

import {
  openingBalanceForBankBalance,
  sumWalletBalance,
  sumWalletBalances,
} from "./balance";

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

test("zůstatek je přesný na haléře", () => {
  // Bez zaokrouhlení by 0,3 − 0,1 vyšlo 0,19999999999999998.
  const balances = sumWalletBalances([
    { walletId: "a", type: "income", amount: 0.3 },
    { walletId: "a", type: "expense", amount: 0.1 },
  ]);

  assert.equal(balances.get("a"), 0.2);
});

test("vklad do spoření volné peníze snižuje, výběr je vrací", () => {
  const balances = sumWalletBalances([
    { walletId: "a", type: "income", amount: 20_000 },
    { walletId: "a", type: "expense", amount: 6_000 },
    { walletId: "a", type: "deposit", amount: 5_000 },
    { walletId: "a", type: "withdrawal", amount: 1_500 },
  ]);

  assert.equal(balances.get("a"), 10_500);
});

test("zůstatek začíná počátečním zůstatkem peněženky", () => {
  const balances = sumWalletBalances(
    [
      { walletId: "a", type: "income", amount: 1_000 },
      { walletId: "a", type: "deposit", amount: 300 },
    ],
    new Map([
      ["a", 5_000.5],
      ["b", -2_000],
    ]),
  );

  assert.equal(balances.get("a"), 5_700.5);

  // Peněženka bez transakcí má zůstatek rovný počátečnímu.
  assert.equal(balances.get("b"), -2_000);
});

test("zůstatek jedné peněženky včetně počátečního", () => {
  const totals = [
    { type: "income", amount: 1_000.3 },
    { type: "expense", amount: 200.1 },
    { type: "deposit", amount: 300 },
    { type: "withdrawal", amount: 50 },
  ];

  assert.equal(sumWalletBalance(totals), 550.2);
  assert.equal(sumWalletBalance(totals, 5_000), 5_550.2);
  assert.equal(sumWalletBalance([], -2_000), -2_000);
});

test("počáteční zůstatek podle zůstatku v bance", () => {
  // Transakce přidávají 3 200,50 Kč, v bance je 15 000 Kč.
  assert.equal(openingBalanceForBankBalance(15_000, 3_200.5), 11_799.5);

  // Účet v mínusu i transakce, které zůstatek snižují.
  assert.equal(openingBalanceForBankBalance(-500, -2_000), 1_500);

  assert.equal(Object.is(openingBalanceForBankBalance(100, 100), 0), true);
});
