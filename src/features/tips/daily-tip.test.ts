import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { TIPS } from "./catalog";
import { buildDailyTips, dailyTipIndex } from "./daily-tip";
import type { WalletTipFacts } from "./types";

describe("TIPS", () => {
  it("má jedinečná ID", () => {
    const ids = TIPS.map((tip) => tip.id);

    assert.equal(new Set(ids).size, ids.length);
  });

  it("každý obecný tip má zdroj s odkazem https", () => {
    for (const tip of TIPS) {
      if (tip.kind === "finance") {
        assert.ok(tip.source.page.trim(), tip.id);
        assert.match(tip.source.url, /^https:\/\//, tip.id);
      }
    }
  });

  it("odkazy do aplikace jsou relativní k peněžence", () => {
    for (const tip of TIPS) {
      if (tip.kind === "feature" && tip.link) {
        assert.doesNotMatch(tip.link.path, /^\//, tip.id);
      }
    }
  });
});

describe("dailyTipIndex", () => {
  it("je pro stejný den a peněženku stejný", () => {
    assert.equal(
      dailyTipIndex("2026-12-08", "wallet-a", 10),
      dailyTipIndex("2026-12-08", "wallet-a", 10),
    );
  });

  it("s dalším dnem se posune o jeden tip, i přes konec měsíce", () => {
    const first = dailyTipIndex("2026-12-31", "wallet-a", 10);

    assert.equal(dailyTipIndex("2027-01-01", "wallet-a", 10), (first + 1) % 10);
  });

  it("je vždy v rozsahu seznamu", () => {
    for (const walletId of ["a", "wallet-b", "cm0abc123"]) {
      const index = dailyTipIndex("2026-12-08", walletId, 7);

      assert.ok(index >= 0 && index < 7);
    }
  });

  it("u prázdného seznamu vrátí 0", () => {
    assert.equal(dailyTipIndex("2026-12-08", "wallet-a", 0), 0);
  });
});

// Peněženka, která používá všechny funkce a nemá tipy na míru.
const ALL_USED: WalletTipFacts = {
  assistantEnabled: true,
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

const ids = (facts: WalletTipFacts) =>
  buildDailyTips({ walletId: "w1", today: "2026-12-08", facts }).items.map(
    (tip) => tip.id,
  );

// ID tipů dne pro `count` po sobě jdoucích dnů.
const dailyIds = (facts: WalletTipFacts, count: number) =>
  Array.from({ length: count }, (_, i) => {
    const today = new Date(Date.UTC(2026, 11, 11 + i))
      .toISOString()
      .slice(0, 10);

    return buildDailyTips({ walletId: "w1", today, facts }).items[0].id;
  });

describe("buildDailyTips", () => {
  it("bez nastaveného AI vynechá tip na asistenta", () => {
    assert.ok(ids(ALL_USED).includes("feature-assistant"));
    assert.ok(
      !ids({ ...ALL_USED, assistantEnabled: false }).includes(
        "feature-assistant",
      ),
    );
  });

  it("tip na funkci ukáže jen tomu, kdo ji ještě nepoužívá", () => {
    assert.ok(!ids(ALL_USED).includes("feature-recurring"));
    assert.ok(
      ids({ ...ALL_USED, hasRecurringPayment: false }).includes(
        "feature-recurring",
      ),
    );

    assert.ok(!ids(ALL_USED).includes("feature-import"));
    assert.ok(
      ids({ ...ALL_USED, hasImport: false }).includes("feature-import"),
    );

    assert.ok(
      ids({ ...ALL_USED, hasTaggedTransaction: false }).includes(
        "feature-tags",
      ),
    );

    assert.ok(!ids(ALL_USED).includes("feature-shared-wallet"));
    assert.ok(
      ids({ ...ALL_USED, hasOtherMember: false }).includes(
        "feature-shared-wallet",
      ),
    );
  });

  it("vyřazení z rozpočtu nabídne jen s rozpočtem v tomto měsíci", () => {
    assert.ok(ids(ALL_USED).includes("feature-budget-exclusion"));
    assert.ok(
      !ids({ ...ALL_USED, hasBudgetThisMonth: false }).includes(
        "feature-budget-exclusion",
      ),
    );
  });

  it("pravidelný vklad nabídne jen s cílem spoření bez pravidelného vkladu", () => {
    const facts = { ...ALL_USED, hasRecurringDeposit: false };

    assert.ok(ids(facts).includes("feature-recurring-deposit"));
    assert.ok(
      !ids({ ...facts, hasSavingsGoal: false }).includes(
        "feature-recurring-deposit",
      ),
    );
  });

  it("tip na míru vynechá obecný tip, který by jen opakoval", () => {
    const result = ids({ ...ALL_USED, hasBudgetThisMonth: false });

    assert.ok(result.includes("personal-budget-transfer"));
    assert.ok(!result.includes("feature-budget-transfer"));
  });

  it("jediný tip na míru je tipem dne každý druhý den", () => {
    const facts = { ...ALL_USED, averageMonthlyIncome: 30000 };
    const regularCount = ids(facts).length - 1;
    const days = dailyIds(facts, 2 * regularCount);

    for (const [i, id] of days.entries()) {
      assert.equal(
        id === "personal-reserve",
        i % 2 === days.indexOf("personal-reserve"),
      );
    }

    // Mezi nimi se vystřídají všechny běžné tipy.
    assert.equal(new Set(days).size, regularCount + 1);
  });

  it("víc tipů na míru se střídá i mezi sebou", () => {
    const days = dailyIds(
      { ...ALL_USED, hasBudgetThisMonth: false, averageMonthlyIncome: 30000 },
      4,
    ).filter((id) => id.startsWith("personal-"));

    assert.deepEqual(days.toSorted(), [
      "personal-budget-transfer",
      "personal-reserve",
    ]);
  });

  it("bez běžných tipů ukáže tipy na míru", () => {
    const { items } = buildDailyTips({
      walletId: "w1",
      today: "2026-12-08",
      facts: { ...ALL_USED, averageMonthlyIncome: 30000 },
      tips: [],
    });

    assert.deepEqual(
      items.map((tip) => tip.id),
      ["personal-reserve"],
    );
  });

  it("tip dne je pro stejný den stejný a další den jiný", () => {
    const build = (today: string) =>
      buildDailyTips({ walletId: "w1", today, facts: ALL_USED }).items[0].id;

    assert.equal(build("2026-12-08"), build("2026-12-08"));
    assert.notEqual(build("2026-12-08"), build("2026-12-09"));
  });

  it("každý tip je v seznamu právě jednou", () => {
    const result = ids({
      ...ALL_USED,
      hasBudgetThisMonth: false,
      averageMonthlyIncome: 30000,
    });

    assert.equal(new Set(result).size, result.length);
  });

  it("doplní adresu odkazu jen tipům na funkce", () => {
    const { items } = buildDailyTips({
      walletId: "w1",
      today: "2026-12-08",
      facts: ALL_USED,
      tips: [
        {
          id: "f",
          kind: "finance",
          text: "Rada",
          source: { page: "Zdroj", url: "https://example.test" },
        },
        {
          id: "a",
          kind: "feature",
          text: "Funkce",
          link: { label: "Rozpočty", path: "rozpocty" },
        },
        { id: "b", kind: "feature", text: "Bez odkazu" },
      ],
    });

    const byId = new Map(items.map((tip) => [tip.id, tip]));

    assert.equal(byId.get("f")?.link, null);
    assert.deepEqual(byId.get("a")?.link, {
      label: "Rozpočty",
      href: "/w1/rozpocty",
    });
    assert.equal(byId.get("b")?.link, null);
  });
});

describe("buildDailyTips – porovnání let", () => {
  it("jen s daty staršími než rok, dokud uživatel neporovnal", () => {
    assert.ok(!ids(ALL_USED).includes("feature-history-compare"));
    assert.ok(
      ids({ ...ALL_USED, hasDataOlderThanYear: true }).includes(
        "feature-history-compare",
      ),
    );
    assert.ok(
      !ids({
        ...ALL_USED,
        hasDataOlderThanYear: true,
        hasComparedYears: true,
      }).includes("feature-history-compare"),
    );
  });
});

describe("buildDailyTips – gratulace", () => {
  it("gratulace je tip dne i v jiné dny a nese akci", () => {
    const facts: WalletTipFacts = {
      ...ALL_USED,
      hasBudgetThisMonth: false,
      averageMonthlyIncome: 30000,
      previousBudget: {
        name: "Listopad",
        totalAmount: 20000,
        spentAmount: 15000,
      },
    };

    for (const today of ["2026-12-01", "2026-12-05", "2026-12-09"]) {
      const [first] = buildDailyTips({ walletId: "w1", today, facts }).items;

      assert.equal(first.id, "personal-budget-congrats");
      assert.deepEqual(first.action, { kind: "save", amount: 5000 });
    }
  });

  it("běžné tipy akci nemají a cíle se tu nenačítají", () => {
    const result = buildDailyTips({
      walletId: "w1",
      today: "2026-12-08",
      facts: ALL_USED,
    });

    assert.ok(result.items.every((tip) => tip.action === null));
    assert.equal(result.savings, null);
  });
});
