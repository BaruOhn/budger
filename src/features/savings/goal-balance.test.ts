import assert from "node:assert/strict";

import test from "node:test";

import {
  findFirstOverdrawnDate,
  netSavedAmount,
  netSavedByGoal,
  netSavedInMonth,
  awaitsCelebration,
} from "./goal-balance";

test("naspořeno je součet vkladů minus výběrů", () => {
  assert.equal(
    netSavedAmount([
      { type: "deposit", amount: 3000 },
      { type: "deposit", amount: 2000 },
      { type: "withdrawal", amount: 1500 },
    ]),
    3500,
  );
});

test("příjmy a výdaje se do naspořené částky nepočítají", () => {
  assert.equal(
    netSavedAmount([
      { type: "income", amount: 20000 },
      { type: "expense", amount: 500 },
      { type: "deposit", amount: 1000 },
    ]),
    1000,
  );
});

test("výběry převyšující vklady dají zápornou částku (kontrola ji odmítne)", () => {
  assert.equal(
    netSavedAmount([
      { type: "deposit", amount: 100 },
      { type: "withdrawal", amount: 250 },
    ]),
    -150,
  );
});

test("součet je přesný na haléře", () => {
  assert.equal(
    netSavedAmount([
      { type: "deposit", amount: 0.3 },
      { type: "withdrawal", amount: 0.1 },
    ]),
    0.2,
  );
});

test("součty se počítají po cílech", () => {
  const saved = netSavedByGoal([
    { savingsGoalId: "car", type: "deposit", amount: 5000 },
    { savingsGoalId: "car", type: "withdrawal", amount: 1000 },
    { savingsGoalId: "trip", type: "deposit", amount: 700 },
    { savingsGoalId: null, type: "expense", amount: 99 },
  ]);

  assert.equal(saved.get("car"), 4000);
  assert.equal(saved.get("trip"), 700);
  assert.equal(saved.has("other"), false);
});

test("výběr před vkladem pošle cíl do minusu, i když součet sedí", () => {
  assert.equal(
    findFirstOverdrawnDate([
      { date: "2026-12-01", type: "deposit", amount: 5000 },
      { date: "2026-11-01", type: "withdrawal", amount: 2000 },
    ]),
    "2026-11-01",
  );
});

test("výběr po vkladu je v pořádku", () => {
  assert.equal(
    findFirstOverdrawnDate([
      { date: "2026-11-01", type: "deposit", amount: 5000 },
      { date: "2026-12-01", type: "withdrawal", amount: 5000 },
    ]),
    null,
  );
});

test("vklad a výběr téhož dne se posoudí dohromady", () => {
  assert.equal(
    findFirstOverdrawnDate([
      { date: "2026-11-01", type: "withdrawal", amount: 3000 },
      { date: "2026-11-01", type: "deposit", amount: 3000 },
    ]),
    null,
  );
});

test("pozdější vklad nezachrání den, kdy byl cíl v minusu", () => {
  assert.equal(
    findFirstOverdrawnDate([
      { date: "2026-10-01", type: "deposit", amount: 1000 },
      { date: "2026-10-15", type: "withdrawal", amount: 1500 },
      { date: "2026-11-01", type: "deposit", amount: 9000 },
    ]),
    "2026-10-15",
  );
});

test("odloženo v měsíci: jen pohyby s datem v měsíci, vklady − výběry", () => {
  const movements = [
    { date: "2026-11-30", amount: 5000 },
    { date: "2026-12-01", amount: 2000 },
    { date: "2026-12-15", amount: -500 },
    { date: "2027-01-01", amount: 1000 },
  ];

  assert.equal(netSavedInMonth(movements, "2026-12"), 1500);
  assert.equal(netSavedInMonth(movements, "2026-10"), 0);
  assert.equal(
    netSavedInMonth([{ date: "2026-12-02", amount: -800 }], "2026-12"),
    -800,
  );
});

test("splněný cíl čeká na gratulaci, dokud nebyla k jeho cílové částce", () => {
  assert.equal(awaitsCelebration(10000, 10000, null), true);
  assert.equal(awaitsCelebration(9999, 10000, null), false);
  // Už oslavený: výběr a vrácení peněz gratulaci neopakuje.
  assert.equal(awaitsCelebration(10500, 10000, 10000), false);
  // Zvýšený cíl, znovu splněný: nová gratulace.
  assert.equal(awaitsCelebration(15000, 15000, 10000), true);
  // Snížený cíl po oslavě vyššího: už se neslaví.
  assert.equal(awaitsCelebration(12000, 8000, 10000), false);
});
