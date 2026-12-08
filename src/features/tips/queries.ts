import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/decimal";

import { isAssistantConfigured } from "@/features/assistant/ai-client";
import { netSavedAmount } from "@/features/savings/goal-balance";

import { averageMonthlyIncome, tipMonthRanges } from "./personal-tips";
import type { WalletTipFacts } from "./types";

/**
 * Fakta o peněžence pro výběr tipů (NEW-1 T2). Jen existence záznamů
 * a součty z databáze, žádné jednotlivé transakce. Přístup
 * k peněžence ověřuje volající (Přehled).
 *
 * @param today dnešní datum YYYY-MM-DD v časovém pásmu aplikace
 */
export async function getWalletTipFacts(
  walletId: string,
  today: string,
): Promise<WalletTipFacts> {
  const ranges = tipMonthRanges(today);

  // Stačí vědět, jestli záznam existuje: findFirst s jediným sloupcem.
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
  ] = await Promise.all([
    prisma.recurringTransaction.findFirst({
      where: { walletId, savingsGoalId: null },
      ...exists,
    }),

    // I zrušený import znamená, že funkci uživatel zná.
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

    // Rozpočet měsíce má začátek a konec na hranicích měsíce (UTC).
    prisma.budget.findFirst({
      where: { walletId, startDate: ranges.currentStart },
      ...exists,
    }),

    prisma.budget.findFirst({
      where: { walletId, startDate: ranges.previousStart },
      ...exists,
    }),

    // Příjmy ukončených měsíců v okně (bez aktuálního měsíce).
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
  ]);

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
  };
}
