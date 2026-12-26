import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  averageMonthlyIncome,
  buildBudgetCongratsTip,
  isOlderThanYear,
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
  hasOtherMember: true,
  hasBudgetThisMonth: true,
  hasBudgetPreviousMonth: true,
  averageMonthlyIncome: null,
  savingsTotal: 0,
  previousBudget: null,
  hasDepositThisMonth: false,
  hasDataOlderThanYear: false,
  hasComparedYears: false,
};

// Den v období gratulace za rozpočet (do 10. dne měsíce).
const TODAY = "2026-12-08";

const personal = (facts: WalletTipFacts) => buildPersonalTips(facts, TODAY);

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
    assert.deepEqual(personal(FACTS), []);
  });

  it("bez rozpočtu v tomto měsíci nabídne převod, když byl minulý měsíc", () => {
    const [tip] = personal({ ...FACTS, hasBudgetThisMonth: false });

    assert.equal(tip.id, "personal-budget-transfer");
  });

  it("bez rozpočtu i minulý měsíc poradí, jak ho sestavit", () => {
    const [tip] = personal({
      ...FACTS,
      hasBudgetThisMonth: false,
      hasBudgetPreviousMonth: false,
    });

    assert.equal(tip.id, "personal-budget-create");
    assert.equal(tip.link?.label, "Vytvořit rozpočet");
  });

  it("rezerva uvede částky z průměrného příjmu a stav spoření", () => {
    const [tip] = personal({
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

describe("buildBudgetCongratsTip", () => {
  const facts: WalletTipFacts = {
    ...FACTS,
    previousBudget: {
      name: "Listopad",
      totalAmount: 20000,
      spentAmount: 16800,
    },
  };

  it("pogratuluje a nabídne odložit zbytek do spoření", () => {
    const tip = buildBudgetCongratsTip(facts, "2026-12-08");

    assert.ok(tip);
    assert.equal(tip.alwaysFirst, true);
    assert.deepEqual(tip.action, { kind: "save", amount: 3200 });
    assert.match(tip.text.replace(/\s/g, " "), /„Listopad“.*3 200 Kč/);
  });

  it("platí jen prvních 10 dní měsíce", () => {
    assert.ok(buildBudgetCongratsTip(facts, "2026-12-10"));
    assert.equal(buildBudgetCongratsTip(facts, "2026-12-11"), null);
  });

  it("zmizí po vkladu do spoření v tomto měsíci", () => {
    assert.equal(
      buildBudgetCongratsTip(
        { ...facts, hasDepositThisMonth: true },
        "2026-12-08",
      ),
      null,
    );
  });

  it("u překročeného rozpočtu ani bez rozpočtu negratuluje", () => {
    assert.equal(
      buildBudgetCongratsTip(
        {
          ...facts,
          previousBudget: {
            name: "Listopad",
            totalAmount: 20000,
            spentAmount: 20000.01,
          },
        },
        "2026-12-08",
      ),
      null,
    );
    assert.equal(buildBudgetCongratsTip(FACTS, "2026-12-08"), null);
  });

  it("rozpočet vyčerpaný přesně: gratulace bez akce", () => {
    const tip = buildBudgetCongratsTip(
      {
        ...facts,
        previousBudget: {
          name: "Listopad",
          totalAmount: 20000,
          spentAmount: 20000,
        },
      },
      "2026-12-08",
    );

    assert.ok(tip);
    assert.equal(tip.action, undefined);
  });

  it("v seznamu tipů na míru je první", () => {
    const tips = personal({
      ...facts,
      hasBudgetThisMonth: false,
      averageMonthlyIncome: 30000,
    });

    assert.equal(tips[0].id, "personal-budget-congrats");
  });
});

describe("isOlderThanYear", () => {
  it("transakce před rokem ano, novější nebo žádná ne", () => {
    const date = (value: string) => new Date(`${value}T00:00:00Z`);

    assert.equal(isOlderThanYear(date("2025-12-08"), "2026-12-09"), true);
    assert.equal(isOlderThanYear(date("2025-12-09"), "2026-12-09"), false);
    assert.equal(isOlderThanYear(date("2026-03-01"), "2026-12-09"), false);
    assert.equal(isOlderThanYear(null, "2026-12-09"), false);
  });
});
