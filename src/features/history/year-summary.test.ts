import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildMonthTotals } from "@/lib/month-totals";

import {
  buildHistoryHref,
  buildYearTotals,
  compareCategoryExpenses,
  comparableMonthCount,
  elapsedMonthsOfYear,
  percentChange,
  resolveYearSelection,
  summarizeYear,
  yearMonthKeys,
  type CategoryInfo,
} from "./year-summary";

const ROWS = [
  { month: "2025-01", type: "income", amount: 20000 },
  { month: "2025-01", type: "expense", amount: 15000.5 },
  { month: "2025-01", type: "deposit", amount: 3000 },
  { month: "2025-01", type: "withdrawal", amount: 1000 },
  { month: "2025-03", type: "expense", amount: 2000 },
  { month: "2024-12", type: "income", amount: 99999 },
];

const yearMonths = (year: number) =>
  buildMonthTotals(yearMonthKeys(year), ROWS);

describe("yearMonthKeys", () => {
  it("leden až prosinec roku", () => {
    const keys = yearMonthKeys(2025);

    assert.equal(keys.length, 12);
    assert.equal(keys[0], "2025-01");
    assert.equal(keys[11], "2025-12");
  });

  it("s buildMonthTotals dá 12 měsíců s nulami tam, kde nic není", () => {
    const months = yearMonths(2025);

    assert.equal(months.length, 12);
    assert.deepEqual(months[0], {
      month: "2025-01",
      income: 20000,
      expenses: 15000.5,
      balance: 4999.5,
      saved: 2000,
    });
    assert.deepEqual(months[1], {
      month: "2025-02",
      income: 0,
      expenses: 0,
      balance: 0,
      saved: 0,
    });
    assert.equal(months[2].balance, -2000);
  });
});

describe("summarizeYear", () => {
  it("součty roku a podíl odloženého z příjmů", () => {
    const summary = summarizeYear(yearMonths(2025));

    assert.equal(summary.income, 20000);
    assert.equal(summary.expenses, 17000.5);
    assert.equal(summary.balance, 2999.5);
    assert.equal(summary.saved, 2000);
    assert.equal(summary.savedShare, 10);
  });

  it("jen prvních N měsíců; bez příjmů podíl chybí", () => {
    const summary = summarizeYear(yearMonths(2025), 2);

    assert.equal(summary.expenses, 15000.5);
    assert.equal(summarizeYear(yearMonths(2023)).savedShare, null);
  });
});

describe("srovnatelné měsíce", () => {
  it("minulý rok 12, aktuální jen uplynulé, budoucí 0", () => {
    assert.equal(elapsedMonthsOfYear(2025, "2026-11"), 12);
    assert.equal(elapsedMonthsOfYear(2026, "2026-11"), 11);
    assert.equal(elapsedMonthsOfYear(2027, "2026-11"), 0);
  });

  it("u porovnání s aktuálním rokem oba roky stejně měsíců", () => {
    assert.equal(comparableMonthCount(2026, 2025, "2026-11"), 11);
    assert.equal(comparableMonthCount(2024, 2026, "2026-11"), 11);
    assert.equal(comparableMonthCount(2025, 2024, "2026-11"), 12);
    assert.equal(comparableMonthCount(2026, null, "2026-11"), 11);
  });
});

describe("percentChange", () => {
  it("změna v celých procentech, bez základu null", () => {
    assert.equal(percentChange(108, 100), 8);
    assert.equal(percentChange(90, 100), -10);
    assert.equal(percentChange(50, -100), 150);
    assert.equal(percentChange(10, 0), null);
  });
});

describe("resolveYearSelection", () => {
  const YEARS = [2026, 2025, 2023];

  it("výchozí letos bez porovnání", () => {
    assert.deepEqual(resolveYearSelection(YEARS, undefined, undefined, 2026), {
      year: 2026,
      compareYear: null,
    });
  });

  it("vybraný rok a porovnání z adresy, neplatná hodnota porovnání vypne", () => {
    assert.deepEqual(resolveYearSelection(YEARS, "2025", "2023", 2026), {
      year: 2025,
      compareYear: 2023,
    });
    assert.deepEqual(resolveYearSelection(YEARS, "2025", "ne", 2026), {
      year: 2025,
      compareYear: null,
    });
  });

  it("rok bez dat vede na aktuální, stejný rok nebo rok bez dat porovnání vypne", () => {
    assert.deepEqual(resolveYearSelection(YEARS, "2019", "2025", 2026), {
      year: 2026,
      compareYear: 2025,
    });
    assert.deepEqual(resolveYearSelection(YEARS, "2023", "2023", 2026), {
      year: 2023,
      compareYear: null,
    });
    assert.deepEqual(resolveYearSelection(YEARS, "2025", "2019", 2026), {
      year: 2025,
      compareYear: null,
    });
  });

  it("jen jeden rok s daty: bez porovnání", () => {
    assert.deepEqual(resolveYearSelection([2026], undefined, undefined, 2026), {
      year: 2026,
      compareYear: null,
    });
  });
});

describe("buildHistoryHref", () => {
  it("porovnání jen s jiným rokem", () => {
    assert.equal(
      buildHistoryHref("w1", 2025, 2024),
      "/w1/historie?rok=2025&porovnat=2024",
    );
    assert.equal(buildHistoryHref("w1", 2025, null), "/w1/historie?rok=2025");
    assert.equal(buildHistoryHref("w1", 2025, 2025), "/w1/historie?rok=2025");
  });
});

describe("buildYearTotals", () => {
  it("roky vzestupně, bez roku jen se spořením", () => {
    assert.deepEqual(
      buildYearTotals([
        { year: 2026, type: "income", amount: 100 },
        { year: 2025, type: "income", amount: 300 },
        { year: 2025, type: "expense", amount: 120.5 },
        { year: 2024, type: "deposit", amount: 50 },
      ]),
      [
        { year: 2025, income: 300, expenses: 120.5, balance: 179.5 },
        { year: 2026, income: 100, expenses: 0, balance: 100 },
      ],
    );
  });
});

describe("compareCategoryExpenses", () => {
  const CATEGORIES: CategoryInfo[] = [
    { id: "food", name: "Potraviny", icon: "groceries", color: "#000000" },
    { id: "rent", name: "Bydlení", icon: "housing", color: "#000000" },
    { id: "fun", name: "Zábava", icon: "entertainment", color: "#000000" },
  ];

  it("od největšího výdaje, se změnou proti porovnávanému roku", () => {
    const result = compareCategoryExpenses(
      CATEGORIES,
      new Map([
        ["food", 1200],
        ["rent", 9000],
      ]),
      new Map([
        ["food", 1000],
        ["fun", 500],
      ]),
    );

    assert.deepEqual(
      result.map(({ id, amount, compareAmount, change }) => ({
        id,
        amount,
        compareAmount,
        change,
      })),
      [
        { id: "rent", amount: 9000, compareAmount: 0, change: null },
        { id: "food", amount: 1200, compareAmount: 1000, change: 20 },
        { id: "fun", amount: 0, compareAmount: 500, change: -100 },
      ],
    );
  });

  it("bez porovnání jen kategorie s výdajem ve vybraném roce", () => {
    const result = compareCategoryExpenses(
      CATEGORIES,
      new Map([["food", 1200]]),
      null,
    );

    assert.deepEqual(
      result.map(({ id, compareAmount, change }) => ({
        id,
        compareAmount,
        change,
      })),
      [{ id: "food", compareAmount: null, change: null }],
    );
  });
});
