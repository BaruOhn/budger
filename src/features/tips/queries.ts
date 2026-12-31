import { isAssistantConfigured } from "@/features/assistant/ai-client";
import { budgetCountedExpensesWhere } from "@/features/budgets/budget-spending";
import { findShownBudget, pinsOfUser } from "@/features/budgets/shown-budget";
import { netSavedAmount } from "@/features/savings/goal-balance";
import { loadSavingsGoals } from "@/features/savings/queries";
import { roundMoneyAmount } from "@/lib/amount";
import { toNumber } from "@/lib/decimal";
import { prisma } from "@/lib/prisma";
import { sumByType } from "@/lib/transaction-totals-query";

import { buildDailyTips, type DailyTips } from "./daily-tip";
import {
  averageMonthlyIncome,
  BUDGET_CONGRATS_LAST_DAY,
  isOlderThanYear,
  RESERVE_SALARIES,
  tipMonthRanges,
} from "./personal-tips";
import type { WalletTipFacts } from "./types";

/*
 * Zjistí fakta o peněžence pro výběr tipů. Stačí existence záznamů a součty,
 * jednotlivé transakce nenačítáme. Přístup k peněžence ověřil volající.
 */
async function getWalletTipFacts(
  walletId: string,
  today: string,
  userId: string,
): Promise<WalletTipFacts> {
  const ranges = tipMonthRanges(today);

  // Stačí vědět, jestli záznam existuje, načteme proto jediný sloupec.
  const exists = { select: { id: true } } as const;

  const [
    recurringPayment,
    transactionImport,
    taggedTransaction,
    savingsGoal,
    recurringDeposit,
    otherMember,
    budgetThisMonth,
    budgetsPreviousMonth,
    incomeInWindow,
    firstTransaction,
    savingsTotals,
    depositThisMonth,
    user,
  ] = await Promise.all([
    prisma.recurringTransaction.findFirst({
      where: { walletId, savingsGoalId: null },
      ...exists,
    }),

    // Zrušený import počítáme taky, funkci uživatel už zná.
    prisma.transactionImport.findFirst({ where: { walletId }, ...exists }),

    prisma.transaction.findFirst({
      where: { walletId, tags: { some: {} } },
      ...exists,
    }),

    prisma.savingsGoal.findFirst({
      where: { walletId, deletedAt: null },
      ...exists,
    }),

    prisma.recurringTransaction.findFirst({
      where: { walletId, savingsGoalId: { not: null } },
      ...exists,
    }),

    // Členství nemá vlastní ID, stačí jiný uživatel peněženky.
    prisma.walletMember.findFirst({
      where: { walletId, userId: { not: userId } },
      select: { userId: true },
    }),

    // Rozpočet měsíce začíná na hranici měsíce v UTC, stačí porovnat začátek.
    prisma.budget.findFirst({
      where: { walletId, startDate: ranges.currentStart },
      ...exists,
    }),

    prisma.budget.findMany({
      where: { walletId, startDate: ranges.previousStart },
      orderBy: { createdAt: "asc" },
      select: {
        pins: pinsOfUser(userId),
        id: true,
        walletId: true,
        name: true,
        totalAmount: true,
        startDate: true,
        endDate: true,
        categoryLimits: { select: { categoryId: true } },
      },
    }),

    // Aktuální měsíc do průměru příjmů nepočítáme, ještě neskončil.
    prisma.transaction.aggregate({
      where: {
        walletId,
        type: "income",
        date: { gte: ranges.incomeWindowStart, lt: ranges.currentStart },
      },
      _sum: { amount: true },
    }),

    prisma.transaction.findFirst({
      where: { walletId },
      orderBy: { date: "asc" },
      select: { date: true },
    }),

    sumByType({ walletId, type: { in: ["deposit", "withdrawal"] } }),

    prisma.transaction.findFirst({
      where: {
        walletId,
        type: "deposit",
        date: { gte: ranges.currentStart, lt: ranges.nextStart },
      },
      ...exists,
    }),

    // Porovnání let je vlastnost uživatele, ne peněženky.
    prisma.user.findUnique({
      where: { id: userId },
      select: { yearComparisonUsedAt: true },
    }),
  ]);

  // Gratulujeme k rozpočtu, který uživatel měl na Přehledu.
  const budgetPreviousMonth = findShownBudget(budgetsPreviousMonth);
  const previousBudgetSpent = await getPreviousBudgetSpent(
    budgetPreviousMonth,
    today,
  );

  return {
    assistantEnabled: isAssistantConfigured(),
    hasRecurringPayment: recurringPayment !== null,
    hasImport: transactionImport !== null,
    hasTaggedTransaction: taggedTransaction !== null,
    hasSavingsGoal: savingsGoal !== null,
    hasRecurringDeposit: recurringDeposit !== null,
    hasOtherMember: otherMember !== null,
    hasBudgetThisMonth: budgetThisMonth !== null,
    hasBudgetPreviousMonth: budgetPreviousMonth !== null,

    averageMonthlyIncome: averageMonthlyIncome({
      incomeTotal: toNumber(incomeInWindow._sum.amount),
      firstTransactionDate: firstTransaction?.date ?? null,
      ranges,
    }),

    savingsTotal: netSavedAmount(savingsTotals),

    previousBudget:
      budgetPreviousMonth && previousBudgetSpent !== null
        ? {
            name: budgetPreviousMonth.name,
            totalAmount: toNumber(budgetPreviousMonth.totalAmount),
            spentAmount: previousBudgetSpent,
          }
        : null,

    hasDepositThisMonth: depositThisMonth !== null,
    hasDataOlderThanYear: isOlderThanYear(
      firstTransaction?.date ?? null,
      today,
    ),
    hasComparedYears: Boolean(user?.yearComparisonUsedAt),
  };
}

/**
 * Vrátí tipy pro kartu Tip na Přehledu.
 *
 * Když některý tip nabízí „Odložit do spoření“, přidá cíle pro okno
 * vkladu a navrženou cílovou částku nového cíle Finanční rezerva.
 *
 * @param today dnešek ve tvaru YYYY-MM-DD v časovém pásmu aplikace.
 */
export async function getDailyTips(
  walletId: string,
  today: string,
  userId: string,
): Promise<DailyTips> {
  const facts = await getWalletTipFacts(walletId, today, userId);
  const tips = buildDailyTips({ walletId, today, facts });

  if (!tips.items.some((tip) => tip.action)) {
    return tips;
  }

  const { goals } = await loadSavingsGoals(walletId);

  return {
    ...tips,
    savings: {
      goals: goals.map((entry) => entry.goal),
      suggestedReserveTarget: facts.averageMonthlyIncome
        ? roundMoneyAmount(facts.averageMonthlyIncome * RESERVE_SALARIES)
        : null,
    },
  };
}

/*
 * Spočítá čerpání rozpočtu minulého měsíce pro gratulaci. Mimo období
 * gratulace vrátí `null` a dotaz vůbec nespustí.
 */
async function getPreviousBudgetSpent(
  budget: Parameters<typeof budgetCountedExpensesWhere>[0] | null,
  today: string,
): Promise<number | null> {
  if (!budget || Number(today.slice(8, 10)) > BUDGET_CONGRATS_LAST_DAY) {
    return null;
  }

  const spent = await prisma.transaction.aggregate({
    where: budgetCountedExpensesWhere(budget),
    _sum: { amount: true },
  });

  return roundMoneyAmount(toNumber(spent._sum.amount));
}
