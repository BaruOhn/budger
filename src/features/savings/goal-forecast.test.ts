import assert from "node:assert/strict";

import test from "node:test";

import { buildGoalForecast, formatMonthLocative } from "./goal-forecast";

test("průměr za 3 ukončené měsíce, probíhající měsíc se nepočítá", () => {
  const forecast = buildGoalForecast({
    targetAmount: 30000,
    currentAmount: 12000,
    movements: [
      // Mimo okno (starší než 3 měsíce).
      { date: "2026-08-15", amount: 5000 },
      { date: "2026-09-10", amount: 2000 },
      { date: "2026-10-10", amount: 3000 },
      { date: "2026-10-20", amount: -500 },
      { date: "2026-11-05", amount: 1500 },
      // Probíhající měsíc.
      { date: "2026-12-02", amount: 1000 },
    ],
    firstMonthKey: "2026-08",
    currentMonthKey: "2026-12",
  });

  assert.equal(forecast.remaining, 18000);
  assert.equal(forecast.monthsUsed, 3);

  // (2 000 + 3 000 − 500 + 1 500) / 3 = 2 000 Kč měsíčně.
  assert.equal(forecast.monthlyAverage, 2000);

  // 18 000 / 2 000 = 9 měsíců od prosince.
  assert.equal(forecast.estimatedMonthKey, "2027-09");
});

test("mladý cíl počítá jen měsíce od svého vzniku", () => {
  const forecast = buildGoalForecast({
    targetAmount: 10000,
    currentAmount: 3000,
    movements: [{ date: "2026-11-03", amount: 3000 }],
    firstMonthKey: "2026-11",
    currentMonthKey: "2026-12",
  });

  assert.equal(forecast.monthsUsed, 1);
  assert.equal(forecast.monthlyAverage, 3000);

  // 7 000 / 3 000 → 3 měsíce (zaokrouhleno nahoru).
  assert.equal(forecast.estimatedMonthKey, "2027-03");
});

test("bez odhadu: cíl z tohoto měsíce nebo bez odkládání", () => {
  const newGoal = buildGoalForecast({
    targetAmount: 10000,
    currentAmount: 1000,
    movements: [{ date: "2026-12-01", amount: 1000 }],
    firstMonthKey: "2026-12",
    currentMonthKey: "2026-12",
  });

  assert.equal(newGoal.monthsUsed, 0);
  assert.equal(newGoal.estimatedMonthKey, null);

  const withdrawing = buildGoalForecast({
    targetAmount: 10000,
    currentAmount: 4000,
    movements: [{ date: "2026-11-01", amount: -1000 }],
    firstMonthKey: "2026-01",
    currentMonthKey: "2026-12",
  });

  assert.equal(withdrawing.monthlyAverage, null);
  assert.equal(withdrawing.estimatedMonthKey, null);
});

test("splněný cíl nemá zbytek ani odhad", () => {
  const forecast = buildGoalForecast({
    targetAmount: 5000,
    currentAmount: 5200,
    movements: [{ date: "2026-11-01", amount: 5200 }],
    firstMonthKey: "2026-11",
    currentMonthKey: "2026-12",
  });

  assert.equal(forecast.isReached, true);
  assert.equal(forecast.remaining, 0);
  assert.equal(forecast.estimatedMonthKey, null);
});

test("měsíc odhadu v 6. pádě", () => {
  assert.equal(formatMonthLocative("2027-09"), "v září 2027");
  assert.equal(formatMonthLocative("2027-07"), "v červenci 2027");
});
