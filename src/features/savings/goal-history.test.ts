import assert from "node:assert/strict";

import test from "node:test";

import { buildGoalHistory } from "./goal-history";

test("stav na konci měsíce: 12 měsíců končících aktuálním, starší pohyby jako počátek", () => {
  const history = buildGoalHistory({
    movements: [
      // Před osou grafu (osa začíná lednem 2026).
      { date: "2025-11-20", amount: 1000 },
      { date: "2026-10-10", amount: 3000.5 },
      { date: "2026-10-20", amount: -500 },
      { date: "2026-12-02", amount: 1000 },
      // Naplánováno dopředu v aktuálním měsíci – patří do jeho konce.
      { date: "2026-12-28", amount: 200 },
    ],
    currentMonthKey: "2026-12",
  });

  assert.equal(history.length, 12);
  assert.equal(history[0].month, "2026-01");
  assert.equal(history[11].month, "2026-12");

  // Počáteční stav z listopadu 2025 je vidět už v lednu.
  assert.equal(history[0].saved, 1000);
  assert.equal(history[8].saved, 1000);

  // Říjen: 1 000 + 3 000,50 − 500.
  assert.equal(history[9].saved, 3500.5);

  // Listopad beze změny, prosinec + 1 200.
  assert.equal(history[10].saved, 3500.5);
  assert.equal(history[11].saved, 4700.5);
});

test("cíl bez pohybů má nulovou řadu", () => {
  const history = buildGoalHistory({
    movements: [],
    currentMonthKey: "2027-02",
  });

  assert.equal(history[0].month, "2026-03");
  assert.ok(history.every((month) => month.saved === 0));
});
