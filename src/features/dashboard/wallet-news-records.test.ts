import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { Prisma } from "@prisma/client";

import {
  SAVINGS_MOVEMENT_COLOR,
  SAVINGS_MOVEMENT_ICON,
} from "@/features/savings/savings-display";

import {
  budgetToNews,
  goalToNews,
  recurringPlanToNews,
  transactionToNews,
} from "./wallet-news-records";

const change = {
  createdById: "marek",
  createdAt: new Date("2026-12-10T12:00:00Z"),
  lastEditedById: "olga",
  lastEditedAt: new Date("2026-12-11T12:00:00Z"),
};
const housing = { name: "Bydlení", icon: "housing", color: "#769EDB" };
const amount = new Prisma.Decimal("1250.50");

describe("transactionToNews", () => {
  const expense = {
    ...change,
    id: "t1",
    type: "expense",
    amount,
    date: new Date("2026-11-05T00:00:00Z"),
    note: "Nájem",
    category: housing,
    savingsGoal: null,
    recurringOccurrence: null,
  };

  it("výdaj má zápornou částku a odkaz na úpravu v jeho měsíci", () => {
    assert.deepEqual(transactionToNews("w1", expense), {
      ...change,
      kind: "transaction",
      link: {
        key: "transaction-t1",
        label: "Nájem",
        subtitle: "Bydlení",
        icon: { kind: "category", id: "housing", color: "#769EDB" },
        amount: { value: -1250.5, tone: "expense" },
        note: "5. listopadu",
        href: "/w1/transakce?month=2026-11&upravit=t1",
      },
    });
  });

  it("vklad a výběr mají vlastní druh, znaménko z pohledu peněženky a ikonu spoření", () => {
    const movement = {
      ...expense,
      note: null,
      category: null,
      savingsGoal: { name: "Dovolená", deletedAt: null },
    };
    const deposit = transactionToNews("w1", { ...movement, type: "deposit" });
    const withdrawal = transactionToNews("w1", {
      ...movement,
      type: "withdrawal",
    });

    assert.equal(deposit.kind, "deposit");
    assert.deepEqual(deposit.link.amount, { value: -1250.5, tone: "savings" });
    assert.equal(deposit.link.label, "Dovolená");
    assert.deepEqual(deposit.link.icon, {
      kind: "category",
      id: SAVINGS_MOVEMENT_ICON,
      color: SAVINGS_MOVEMENT_COLOR,
    });

    assert.equal(withdrawal.kind, "withdrawal");
    assert.deepEqual(withdrawal.link.amount, {
      value: 1250.5,
      tone: "savings",
    });
  });

  it("transakce z pravidelného plánu nemá autora, poslední úpravu ale ano", () => {
    const news = transactionToNews("w1", {
      ...expense,
      recurringOccurrence: { id: "o1" },
    });

    assert.equal(news.createdById, null);
    assert.equal(news.lastEditedById, "olga");
  });
});

describe("budgetToNews a goalToNews", () => {
  it("rozpočet a cíl mají neutrální částku bez znaménka a odkaz na detail", () => {
    const budget = budgetToNews("w1", {
      ...change,
      id: "b1",
      name: "Prosinec",
      totalAmount: amount,
    });
    const goal = goalToNews("w1", {
      ...change,
      id: "g1",
      name: "Auto",
      icon: "car",
      color: "#77BFA3",
      targetAmount: amount,
    });

    assert.deepEqual(budget, {
      ...change,
      kind: "budget",
      link: {
        key: "budget-b1",
        label: "Prosinec",
        subtitle: "Rozpočet",
        icon: { kind: "budget" },
        amount: { value: 1250.5, tone: "neutral" },
        note: null,
        href: "/w1/rozpocty/b1",
      },
    });
    assert.deepEqual(goal, {
      ...change,
      kind: "goal",
      link: {
        key: "goal-g1",
        label: "Auto",
        subtitle: "Cíl spoření",
        icon: { kind: "category", id: "car", color: "#77BFA3" },
        amount: { value: 1250.5, tone: "neutral" },
        note: null,
        href: "/w1/sporeni/g1",
      },
    });
  });
});

describe("recurringPlanToNews", () => {
  const plan = {
    ...change,
    id: "p1",
    name: "Nájem",
    type: "expense",
    amount,
    frequency: "monthly",
    category: housing,
    savingsGoal: null,
  };

  it("pravidelná platba se otevře v Transakcích, příjem má kladnou částku", () => {
    assert.deepEqual(recurringPlanToNews("w1", plan), {
      ...change,
      kind: "recurringPayment",
      link: {
        key: "plan-p1",
        label: "Nájem",
        subtitle: "Pravidelná platba",
        icon: { kind: "category", id: "housing", color: "#769EDB" },
        amount: { value: -1250.5, tone: "expense" },
        note: "měsíčně",
        href: "/w1/transakce/pravidelne?upravit=p1",
      },
    });
    assert.deepEqual(
      recurringPlanToNews("w1", { ...plan, type: "income" }).link.amount,
      { value: 1250.5, tone: "income" },
    );
  });

  it("pravidelný vklad se jmenuje podle cíle a otevře se ve Spoření", () => {
    const news = recurringPlanToNews("w1", {
      ...plan,
      name: "Starý název",
      type: "deposit",
      category: null,
      savingsGoal: { name: "Auto", icon: "car", color: "#77BFA3" },
    });

    assert.equal(news.kind, "recurringDeposit");
    assert.equal(news.link.label, "Auto");
    assert.equal(news.link.subtitle, "Pravidelný vklad");
    assert.deepEqual(news.link.amount, { value: -1250.5, tone: "savings" });
    assert.equal(news.link.href, "/w1/sporeni/pravidelne?upravit=p1");
  });
});
