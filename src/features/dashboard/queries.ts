import { prisma } from "@/lib/prisma";

import { requireWalletAccess } from "@/lib/auth-utils";

import { getAddTransactionFormOptions } from "@/features/transactions/getAddTransactionFormOptions";

import type { HistoryPeriod } from "@/lib/history/period";

import type { DashboardData } from "./types";

interface GetDashboardDataInput {
  walletId: string;

  period: Pick<HistoryPeriod, "start" | "endExclusive" | "label">;
}

export async function getDashboardData({
  walletId,
  period,
}: GetDashboardDataInput): Promise<DashboardData> {
  await requireWalletAccess(walletId);

  const [transactions, activeBudget, latestGoal, formOptions] =
    await Promise.all([
      /*
       * Všechny transakce vybraného měsíce
       * slouží pro příjmy, výdaje a bilanci.
       *
       * Výjimky potřebujeme pro samostatný
       * výpočet aktivního rozpočtu.
       */
      prisma.transaction.findMany({
        where: {
          walletId,

          date: { gte: period.start, lt: period.endExclusive },
        },

        select: {
          amount: true,
          type: true,
          categoryId: true,

          category: { select: { name: true } },

          budgetExclusions: { select: { budgetId: true } },
        },
      }),

      /*
       * Aktivní rozpočet je poslední rozpočet,
       * se kterým uživatel ve vybraném měsíci
       * interagoval.
       */
      prisma.budget.findFirst({
        where: {
          walletId,
          startDate: period.start,
          endDate: period.endExclusive,
        },

        include: {
          categoryLimits: {
            include: {
              /*
               * Název potřebujeme i pro kategorie,
               * které zatím nemají žádnou útratu.
               */
              category: { select: { name: true } },
            },
          },
        },

        orderBy: [{ lastActivityAt: "desc" }, { createdAt: "desc" }],
      }),

      /*
       * Spořicí cíl je globální.
       * Výběr měsíce jeho celkový stav neomezuje.
       */
      prisma.savingsGoal.findFirst({
        where: { walletId },

        include: { contributions: { select: { amount: true } } },

        orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
      }),

      getAddTransactionFormOptions(walletId),
    ]);

  let totalIncome = 0;
  let totalExpenses = 0;

  /*
   * Kategorie aktivního rozpočtu jsou jedinými
   * kategoriemi, jejichž výdaje se započítávají
   * do rozpočtové karty.
   */
  const activeBudgetCategoryIds = new Set(
    activeBudget?.categoryLimits.map((limit) => limit.categoryId) ?? [],
  );

  const budgetSpentByCategory = new Map<string, number>();

  let activeBudgetSpent = 0;

  transactions.forEach((transaction) => {
    const amount = Math.abs(transaction.amount);

    if (transaction.type === "income") {
      totalIncome += amount;
      return;
    }

    if (transaction.type !== "expense") {
      return;
    }

    /*
     * Celkové výdaje dashboardu zahrnují
     * všechny výdaje vybraného měsíce.
     */
    totalExpenses += amount;

    if (!activeBudget) {
      return;
    }

    if (!activeBudgetCategoryIds.has(transaction.categoryId)) {
      return;
    }

    const isExcluded = transaction.budgetExclusions.some(
      (exclusion) => exclusion.budgetId === activeBudget.id,
    );

    if (isExcluded) {
      return;
    }

    /*
     * Tato transakce odpovídá pravidlům
     * aktivního rozpočtu.
     */
    activeBudgetSpent += amount;

    const currentCategorySpent =
      budgetSpentByCategory.get(transaction.categoryId) ?? 0;

    budgetSpentByCategory.set(
      transaction.categoryId,
      currentCategorySpent + amount,
    );
  });

  /*
   * Kategorie vycházejí přímo z limitů aktivního rozpočtu.
   * Zobrazí se i kategorie s nulovým čerpáním a naopak se
   * nezobrazí kategorie, které do rozpočtu nepatří.
   */
  const budget = activeBudget
    ? {
        id: activeBudget.id,
        name: activeBudget.name,
        spentAmount: activeBudgetSpent,
        totalAmount: activeBudget.totalAmount,

        categories: activeBudget.categoryLimits
          .map((limit) => {
            const spentAmount =
              budgetSpentByCategory.get(limit.categoryId) ?? 0;

            const rawProgress =
              limit.amount > 0
                ? (spentAmount / limit.amount) * 100
                : spentAmount > 0
                  ? 100
                  : 0;

            let status: "safe" | "warning" | "danger" | "neutral" = "neutral";

            if (limit.amount > 0) {
              if (rawProgress >= 100) {
                status = "danger";
              } else if (rawProgress >= 80) {
                status = "warning";
              } else {
                status = "safe";
              }
            }

            return {
              id: limit.categoryId,
              name: limit.category.name,
              spentAmount,
              limitAmount: limit.amount,
              progressPercent: Math.min(rawProgress, 100),
              status,
            };
          })
          .sort((a, b) => b.spentAmount - a.spentAmount)
          .slice(0, 5),
      }
    : null;

  const savingsGoal = latestGoal
    ? {
        name: latestGoal.name,
        savedAmount: latestGoal.contributions.reduce(
          (sum, contribution) => sum + contribution.amount,
          0,
        ),
        targetAmount: latestGoal.targetAmount,
      }
    : null;

  return {
    monthLabel: period.label,

    summary: {
      income: totalIncome,
      expenses: totalExpenses,
      balance: totalIncome - totalExpenses,
    },

    budget,

    savingsGoal,

    tip: "Zaznamenávej transakce pravidelně, přehled pak bude co nejpřesnější.",

    formOptions,
  };
}
