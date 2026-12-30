import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { Prisma } from "@prisma/client";

import {
  budgetToContext,
  buildContextTotals,
  categoryRowsToContext,
  goalToContext,
  recurringPaymentToContext,
  sumRecurringMonthly,
} from "./wallet-context-records";

const decimal = (value: string) => new Prisma.Decimal(value);

describe("buildContextTotals", () => {
  const totals = buildContextTotals({
    month: [
      { type: "income", amount: 0.3 },
      { type: "expense", amount: 0.1 },
      { type: "deposit", amount: 500 },
      { type: "withdrawal", amount: 200 },
    ],
    year: [{ type: "income", amount: 1000 }],
    previousYearSamePeriod: [{ type: "expense", amount: 800 }],
    allTime: [
      { type: "income", amount: 5000 },
      { type: "expense", amount: 1500 },
      { type: "deposit", amount: 1000 },
    ],
    openingBalance: 200,
  });

  it("vklady do spoření nepočítá jako výdaje", () => {
    assert.equal(totals.currentMonthExpenses, 0.1);
    assert.equal(totals.currentMonthBalance, 0.2);
    assert.equal(totals.currentMonthSaved, 300);
  });

  it("volné peníze jsou bez spoření a s počátečním zůstatkem", () => {
    assert.equal(totals.walletBalance, 2700);
    assert.equal(totals.savingsTotal, 1000);
  });

  it("typ bez transakcí má nulu", () => {
    assert.equal(totals.currentYearExpenses, 0);
    assert.equal(totals.previousYearSamePeriodIncome, 0);
    assert.equal(totals.previousYearSamePeriodExpenses, 800);
  });
});

describe("categoryRowsToContext", () => {
  const row = (categoryId: string | null, type: string, amount: string) => ({
    categoryId,
    type,
    _sum: { amount: decimal(amount) },
    _count: { _all: 2 },
  });
  const names = new Map([
    ["food", "Potraviny"],
    ["home", "Bydlení"],
    ["salary", "Výplata"],
  ]);

  it("rozdělí výdaje a příjmy a řadí je od nejvyšší částky", () => {
    assert.deepEqual(
      categoryRowsToContext(
        [
          row("food", "expense", "900.50"),
          row("salary", "income", "30000"),
          row("home", "expense", "12000"),
        ],
        names,
      ),
      {
        expenses: [
          { categoryName: "Bydlení", amount: 12000, transactionCount: 2 },
          { categoryName: "Potraviny", amount: 900.5, transactionCount: 2 },
        ],
        income: [
          { categoryName: "Výplata", amount: 30000, transactionCount: 2 },
        ],
      },
    );
  });

  it("řádek bez známé kategorie vynechá", () => {
    assert.deepEqual(
      categoryRowsToContext(
        [row(null, "expense", "10"), row("other", "expense", "20")],
        names,
      ),
      { expenses: [], income: [] },
    );
  });
});

describe("budgetToContext", () => {
  const budget = {
    id: "b1",
    name: "Domácnost",
    totalAmount: decimal("3100"),
    categoryLimits: [
      {
        categoryId: "food",
        amount: decimal("2000"),
        category: { name: "Potraviny" },
      },
      {
        categoryId: "fun",
        amount: decimal("1100"),
        category: { name: "Zábava" },
      },
    ],
  };
  const expense = (
    categoryId: string,
    amount: number,
    day: string,
    excludedFrom: string[] = [],
  ) => ({
    categoryId,
    amount,
    date: new Date(`2026-12-${day}T00:00:00Z`),
    budgetExclusions: excludedFrom.map((budgetId) => ({ budgetId })),
  });
  const period = { monthKey: "2026-12", today: "2026-12-10" };

  it("počítá jen sledované kategorie bez vyřazených výdajů", () => {
    assert.deepEqual(
      budgetToContext(
        budget,
        [
          expense("food", 1000, "05"),
          expense("food", 400, "06", ["b1"]),
          expense("food", 50, "07", ["b2"]),
          expense("home", 9000, "01"),
        ],
        period,
      ),
      {
        name: "Domácnost",
        totalAmount: 3100,
        spentAmount: 1050,
        remainingAmount: 2050,

        // 2 050 Kč na 22 dní od 10. do 31. prosince.
        perDayRemaining: 93.18,

        // Plán k 10. dni je 1 000 Kč.
        aheadOfPlan: 50,
        categoryLimits: [
          { categoryName: "Potraviny", limitAmount: 2000, spentAmount: 1050 },
          { categoryName: "Zábava", limitAmount: 1100, spentAmount: 0 },
        ],
      },
    );
  });

  it("výdaj zapsaný dopředu čerpá rozpočet, ale tempo nemění", () => {
    const context = budgetToContext(
      budget,
      [expense("fun", 500, "20")],
      period,
    );

    assert.equal(context.spentAmount, 500);
    assert.equal(context.aheadOfPlan, -1000);
  });

  it("překročený rozpočet má záporný zbytek a nic na den", () => {
    const context = budgetToContext(
      budget,
      [expense("food", 4000, "02")],
      period,
    );

    assert.equal(context.remainingAmount, -900);
    assert.equal(context.perDayRemaining, null);
  });

  it("rozpočet bez kategorií sleduje všechny výdaje", () => {
    const context = budgetToContext(
      { ...budget, categoryLimits: [] },
      [expense("food", 100, "02"), expense("home", 200, "02")],
      period,
    );

    assert.equal(context.spentAmount, 300);
    assert.deepEqual(context.categoryLimits, []);
  });
});

const goal = goalToContext({
  goal: {
    id: "g1",
    name: "Dovolená",
    icon: "gift",
    color: "#769EDB",
    pinned: true,
    currentAmount: 4000,
    targetAmount: 10000,
    recurringDeposits: [
      { id: "d1", amount: 100, frequency: "weekly", status: "ACTIVE" },
      { id: "d2", amount: 900, frequency: "monthly", status: "PAUSED" },
    ],
  },
  forecast: {
    remaining: 6000,
    isReached: false,
    monthlyAverage: 1000,
    monthsUsed: 3,
    estimatedMonthKey: "2027-06",
  },
});

describe("goalToContext", () => {
  it("vklady přepočte na měsíc a interní ID ani vzhled nepředá", () => {
    assert.deepEqual(goal, {
      name: "Dovolená",
      targetAmount: 10000,
      currentAmount: 4000,
      remainingAmount: 6000,
      isReached: false,
      monthlyAverage: 1000,
      estimatedCompletionMonth: "2027-06",
      recurringDeposits: [
        {
          amount: 100,
          frequency: "weekly",
          monthlyAmount: 433.33,
          status: "ACTIVE",
        },
        {
          amount: 900,
          frequency: "monthly",
          monthlyAmount: 900,
          status: "PAUSED",
        },
      ],
    });
  });
});

describe("pravidelné platby", () => {
  const plan = {
    name: "Pojištění",
    amount: decimal("1200"),
    type: "expense",
    frequency: "yearly",
    status: "ACTIVE",
    nextDate: new Date("2027-01-15T00:00:00Z"),
    category: { name: "Bydlení" },
  };
  const payment = recurringPaymentToContext(plan);

  it("roční platbu přepočte na měsíc", () => {
    assert.deepEqual(payment, {
      name: "Pojištění",
      amount: 1200,
      type: "expense",
      frequency: "yearly",
      monthlyAmount: 100,
      status: "ACTIVE",
      nextDate: "2027-01-15",
      categoryName: "Bydlení",
    });
  });

  it("měsíční součty jsou zvlášť podle druhu a bez pozastavených", () => {
    assert.deepEqual(
      sumRecurringMonthly(
        [
          payment,
          { ...payment, status: "PAUSED" },
          { ...payment, type: "income", monthlyAmount: 30000 },
        ],
        [goal],
      ),
      { expenses: 100, income: 30000, savingsDeposits: 433.33 },
    );
  });
});
