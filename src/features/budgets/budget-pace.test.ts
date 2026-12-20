import assert from "node:assert/strict";

import test from "node:test";

import { buildBudgetPace, describeDailyAllowance } from "./budget-pace";

test("aktuální měsíc: plán k dnešku a na den se počítají i s dneškem", () => {
  const pace = buildBudgetPace({
    monthKey: "2026-12",
    total: 3100,
    transactions: [
      { date: "2026-12-01", amount: 100 },
      { date: "2026-12-01", amount: 50.5 },
      { date: "2026-12-03", amount: 200 },
      // Budoucí transakce (naplánovaná dopředu) se k dnešku nepočítá.
      { date: "2026-12-20", amount: 999 },
    ],
    today: "2026-12-03",
  });

  assert.equal(pace.period, "current");

  // 3 dny z 31 při limitu 3 100 Kč.
  assert.equal(pace.plannedToDate, 300);

  // Utraceno 350,50 oproti plánu 300 k 3. dni.
  assert.equal(pace.aheadOfPace, 50.5);

  // Zbývá 2 749,50 na 29 dní (3.–31. prosince).
  assert.equal(pace.perDayRemaining, 94.81);
});

test("minulý a budoucí měsíc nemají plán k dnešku", () => {
  const past = buildBudgetPace({
    monthKey: "2026-02",
    total: 2800,
    transactions: [{ date: "2026-02-10", amount: 1000 }],
    today: "2026-12-03",
  });

  assert.deepEqual(past, {
    period: "past",
    plannedToDate: null,
    aheadOfPace: null,
    perDayRemaining: null,
  });

  const future = buildBudgetPace({
    monthKey: "2027-01",
    total: 2800,
    transactions: [],
    today: "2026-12-03",
  });

  assert.equal(future.period, "future");
  assert.equal(future.plannedToDate, null);
});

test("vyčerpaný limit nemá útratu na den", () => {
  const pace = buildBudgetPace({
    monthKey: "2026-12",
    total: 1000,
    transactions: [{ date: "2026-12-02", amount: 1200 }],
    today: "2026-12-05",
  });

  assert.equal(pace.perDayRemaining, null);
  // Plán k 5. dni: 1 000 × 5 / 31 = 161,29 Kč.
  assert.equal(pace.aheadOfPace, 1038.71);
});

test("věta o tempu jen v aktuálním měsíci se zbývajícími penězi", () => {
  const current = buildBudgetPace({
    monthKey: "2026-12",
    total: 3100,
    transactions: [{ date: "2026-12-01", amount: 100 }],
    today: "2026-12-07",
  });

  // 3 000 Kč na 25 dní (7. až 31. prosince).
  assert.match(
    describeDailyAllowance(current) ?? "",
    /^Do konce měsíce můžeš utrácet ještě 120\sKč za den\.$/,
  );

  const overspent = buildBudgetPace({
    monthKey: "2026-12",
    total: 100,
    transactions: [{ date: "2026-12-01", amount: 150 }],
    today: "2026-12-07",
  });

  assert.equal(describeDailyAllowance(overspent), null);

  const past = buildBudgetPace({
    monthKey: "2026-11",
    total: 100,
    transactions: [],
    today: "2026-12-07",
  });

  assert.equal(describeDailyAllowance(past), null);
});
