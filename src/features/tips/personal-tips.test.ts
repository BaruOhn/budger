import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  averageMonthlyIncome,
  buildPersonalTips,
  shouldShowPersonalReserveTip,
  tipMonthRanges,
} from "./personal-tips";
import type { WalletTipFacts } from "./types";

const FACTS: WalletTipFacts = {
  assistantEnabled: false,
  hasRecurringPayment: true,
  hasImport: true,
  hasTaggedTransaction: true,
  hasSavingsGoal: true,
  hasRecurringDeposit: true,
  hasBudgetThisMonth: true,
  hasBudgetPreviousMonth: true,
  averageMonthlyIncome: null,
  savingsTotal: 0,
};

const utc = (value: string) => new Date(`${value}T00:00:00Z`);

describe("tipMonthRanges", () => {
  it("určí hranice měsíců i přes přelom roku", () => {
    const ranges = tipMonthRanges("2027-01-15");

    assert.deepEqual(ranges, {
      currentStart: utc("2027-01-01"),
      previousStart: utc("2026-12-01"),
      nextStart: utc("2027-02-01"),
      incomeWindowStart: utc("2026-07-01"),
    });
  });
});

describe("averageMonthlyIncome", () => {
  const ranges = tipMonthRanges("2026-12-08");

  it("dělí počtem ukončených měsíců v okně (nejvýš 6)", () => {
    assert.equal(
      averageMonthlyIncome({
        incomeTotal: 180000,
        firstTransactionDate: utc("2024-01-10"),
        ranges,
      }),
      30000,
    );
  });

  it("u nové peněženky počítá jen měsíce od první transakce", () => {
    // Září, říjen, listopad = 3 ukončené měsíce.
    assert.equal(
      averageMonthlyIncome({
        incomeTotal: 90000,
        firstTransactionDate: utc("2026-09-20"),
        ranges,
      }),
      30000,
    );
  });

  it("bez ukončeného měsíce, transakcí nebo příjmů vrátí null", () => {
    assert.equal(
      averageMonthlyIncome({
        incomeTotal: 5000,
        firstTransactionDate: utc("2026-12-01"),
        ranges,
      }),
      null,
    );
    assert.equal(
      averageMonthlyIncome({
        incomeTotal: 5000,
        firstTransactionDate: null,
        ranges,
      }),
      null,
    );
    assert.equal(
      averageMonthlyIncome({
        incomeTotal: 0,
        firstTransactionDate: utc("2026-01-01"),
        ranges,
      }),
      null,
    );
  });
});

describe("shouldShowPersonalReserveTip", () => {
  it("ukáže se, dokud ve spoření není šest průměrných příjmů", () => {
    const facts = { ...FACTS, averageMonthlyIncome: 30000 };

    assert.equal(
      shouldShowPersonalReserveTip({ ...facts, savingsTotal: 179999 }),
      true,
    );
    assert.equal(
      shouldShowPersonalReserveTip({ ...facts, savingsTotal: 180000 }),
      false,
    );
  });

  it("bez známého příjmu se neukáže", () => {
    assert.equal(shouldShowPersonalReserveTip(FACTS), false);
  });
});

describe("buildPersonalTips", () => {
  it("bez tipů na míru vrátí prázdný seznam", () => {
    assert.deepEqual(buildPersonalTips(FACTS), []);
  });

  it("bez rozpočtu v tomto měsíci nabídne převod, když byl minulý měsíc", () => {
    const [tip] = buildPersonalTips({ ...FACTS, hasBudgetThisMonth: false });

    assert.equal(tip.id, "personal-budget-transfer");
  });

  it("bez rozpočtu i minulý měsíc poradí, jak ho sestavit (se zdrojem)", () => {
    const [tip] = buildPersonalTips({
      ...FACTS,
      hasBudgetThisMonth: false,
      hasBudgetPreviousMonth: false,
    });

    assert.equal(tip.id, "personal-budget-create");
    assert.ok(tip.source);
  });

  it("rezerva uvede částky z průměrného příjmu a stav spoření", () => {
    const [tip] = buildPersonalTips({
      ...FACTS,
      averageMonthlyIncome: 30000,
      savingsTotal: 45000,
    });

    assert.equal(tip.id, "personal-reserve");

    // Mezera v částce je nezlomitelná (formát cs-CZ).
    const text = tip.text.replace(/\s/g, " ");

    assert.match(text, /30 000 Kč a 180 000 Kč/);
    assert.match(text, /Ve spoření teď máš 45 000 Kč/);
  });
});
