import assert from "node:assert/strict";

import test from "node:test";

import {
  DASHBOARD_CARDS,
  getVisibleDashboardCards,
  parseHiddenDashboardCards,
} from "./dashboard-cards";

test("seznam skrytých karet se seřadí a zbaví duplicit", () => {
  assert.deepEqual(parseHiddenDashboardCards(["tip", "budget", "tip"]), [
    "budget",
    "tip",
  ]);

  assert.deepEqual(parseHiddenDashboardCards([]), []);
});

test("neznámé ID nebo jiná hodnota než pole se odmítne", () => {
  for (const value of [
    ["budget", "unknown"],
    [42],
    "budget",
    null,
    undefined,
    { 0: "budget" },
  ]) {
    assert.equal(parseHiddenDashboardCards(value), null);
  }
});

test("bez skrytých karet se zobrazí všechny", () => {
  assert.deepEqual(
    getVisibleDashboardCards([]),
    DASHBOARD_CARDS.map((card) => card.id),
  );
});

test("skryté a neznámé ID se ze zobrazených karet vynechají", () => {
  assert.deepEqual(getVisibleDashboardCards(["budget", "removed-card"]), [
    "trend",
    "month-summary",
    "expense-categories",
    "savings-goal",
    "upcoming-payments",
    "tip",
    "first-steps",
  ]);
});
