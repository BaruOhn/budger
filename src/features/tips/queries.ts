import { isAssistantConfigured } from "@/features/assistant/ai-client";
import { netSavedAmount } from "@/features/savings/goal-balance";
import { loadSavingsGoals } from "@/features/savings/queries";
import { roundMoneyAmount } from "@/lib/amount";
import { toNumber } from "@/lib/decimal";
import { prisma } from "@/lib/prisma";

import { buildDailyTips, type DailyTips } from "./daily-tip";
import {
  averageMonthlyIncome,
  BUDGET_CONGRATS_LAST_DAY,
  isOlderThanYear,
  RESERVE_SALARIES,
  tipMonthRanges,
  type TipMonthRanges,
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
    budgetThisMonth,
    budgetPreviousMonth,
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

    // Rozpočet měsíce začíná na hranici měsíce v UTC, stačí porovnat začátek.
    prisma.budget.findFirst({
      where: { walletId, startDate: ranges.currentStart },
      ...exists,
    }),

    // Připnutý rozpočet minulého měsíce, jinak ten nejdřív založený.
    prisma.budget.findFirst({
      where: { walletId, startDate: ranges.previousStart },
      orderBy: [{ pinned: "desc" }, { createdAt: "asc" }],
      select: {
        id: true,
        name: true,
        totalAmount: true,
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

    prisma.transaction.groupBy({
      by: ["type"],
      where: { walletId, type: { in: ["deposit", "withdrawal"] } },
      _sum: { amount: true },
    }),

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

  const previousBudgetSpent = await getPreviousBudgetSpent(
    walletId,
    budgetPreviousMonth,
    ranges,
    today,
  );

  return {
    assistantEnabled: isAssistantConfigured(),
    hasRecurringPayment: recurringPayment !== null,
    hasImport: transactionImport !== null,
    hasTaggedTransaction: taggedTransaction !== null,
    hasSavingsGoal: savingsGoal !== null,
    hasRecurringDeposit: recurringDeposit !== null,
    hasBudgetThisMonth: budgetThisMonth !== null,
    hasBudgetPreviousMonth: budgetPreviousMonth !== null,

    averageMonthlyIncome: averageMonthlyIncome({
      incomeTotal: toNumber(incomeInWindow._sum.amount),
      firstTransactionDate: firstTransaction?.date ?? null,
      ranges,
    }),

    savingsTotal: netSavedAmount(
      savingsTotals.map((row) => ({
        type: row.type,
        amount: toNumber(row._sum.amount),
      })),
    ),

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
 * Spočítá čerpání rozpočtu minulého měsíce pro gratulaci podle stejného
 * pravidla jako `budget-spending.ts`. Mimo období gratulace vrátí `null`
 * a dotaz vůbec nespustí.
 */
async function getPreviousBudgetSpent(
  walletId: string,
  budget: { id: string; categoryLimits: { categoryId: string }[] } | null,
  ranges: TipMonthRanges,
  today: string,
): Promise<number | null> {
  if (!budget || Number(today.slice(8, 10)) > BUDGET_CONGRATS_LAST_DAY) {
    return null;
  }

  const categoryIds = budget.categoryLimits.map((limit) => limit.categoryId);

  const spent = await prisma.transaction.aggregate({
    where: {
      walletId,
      type: "expense",
      date: { gte: ranges.previousStart, lt: ranges.currentStart },
      ...(categoryIds.length > 0 && { categoryId: { in: categoryIds } }),
      budgetExclusions: { none: { budgetId: budget.id } },
    },
    _sum: { amount: true },
  });

  return roundMoneyAmount(toNumber(spent._sum.amount));
}
