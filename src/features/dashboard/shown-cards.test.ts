import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DASHBOARD_CARDS } from "./dashboard-cards";
import { getShownDashboardCards } from "./shown-cards";
import type { DashboardData } from "./types";

const summary = {
  income: 0,
  expenses: 0,
  balance: 0,
  walletBalance: 0,
  walletTotals: { openingBalance: 0, income: 0, expenses: 0 },
  savingsTotal: 0,
  balanceAsOf: null,
};
const emptyMonth = {
  month: "2026-12",
  income: 0,
  expenses: 0,
  balance: 0,
  saved: 0,
};
const firstSteps = {
  hasTransaction: false,
  hasBudget: false,
  hasSavingsGoal: false,
  hasRecurring: false,
};

// Peněženka bez záznamů, která má za sebou První kroky.
const emptyWallet: DashboardData = {
  visibleCards: DASHBOARD_CARDS.map((card) => card.id),
  today: "2026-12-30",
  summary,
  trend: [emptyMonth],
  expenseCategories: [],
  budget: null,
  savingsGoal: null,
  upcomingPayments: {
    items: [],
    totalCount: 0,
    expenseTotal: 0,
    incomeTotal: 0,
    depositTotal: 0,
  },
  tips: {
    items: [{ id: "tip", text: "Rada", link: null, action: null }],
    savings: null,
  },
  firstSteps: null,
};

const shown = (overrides: Partial<DashboardData>) => [
  ...getShownDashboardCards({ ...emptyWallet, ...overrides }),
];

describe("getShownDashboardCards", () => {
  it("bez Prvních kroků ukáže i prázdné karty", () => {
    assert.deepEqual(shown({}), [
      "trend",
      "month-summary",
      "expense-categories",
      "budget",
      "savings-goal",
      "upcoming-payments",
      "tip",
    ]);
  });

  it("s Prvními kroky skryje prázdné karty i tip", () => {
    assert.deepEqual(shown({ firstSteps }), ["first-steps"]);
  });

  it("s Prvními kroky ukáže karty, které už něco obsahují", () => {
    assert.deepEqual(
      shown({
        firstSteps,
        summary: { ...summary, walletBalance: 500 },
        trend: [
          { ...emptyMonth, month: "2026-11" },
          { ...emptyMonth, expenses: 120 },
        ],
      }),
      ["trend", "month-summary", "first-steps"],
    );
  });

  it("bilanci s penězi jen ve spoření nebere jako prázdnou", () => {
    assert.deepEqual(
      shown({ firstSteps, summary: { ...summary, savingsTotal: 500 } }),
      ["month-summary", "first-steps"],
    );
  });

  it("kartu skrytou v nastavení neukáže", () => {
    assert.deepEqual(
      shown({ visibleCards: ["budget"], summary: null, trend: null }),
      ["budget"],
    );
    assert.deepEqual(shown({ visibleCards: [] }), []);
  });

  it("tip neukáže, když pro dnešek žádný není", () => {
    assert.ok(!shown({ tips: { items: [], savings: null } }).includes("tip"));
  });
});
