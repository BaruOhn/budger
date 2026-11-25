import { prisma } from "@/lib/prisma";
import { roundMoneyAmount } from "@/lib/amount";
import { toNumber, withNumberAmounts } from "@/lib/decimal";

import { requireWalletAccess } from "@/lib/auth-utils";

import { getAddTransactionFormOptions } from "@/features/transactions/getAddTransactionFormOptions";
import { budgetTracksCategory } from "@/features/budgets/budgetSpending";
import { netSavedAmount } from "@/features/savings/goal-balance";

import { getVisibleDashboardCards } from "./dashboardCards";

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
  // Řádek peněženky (i se skrytými kartami) se načítá už při ověření přístupu.
  const { wallet } = await requireWalletAccess(walletId);

  /*
   * Data skrytých karet se vůbec nenačítají.
   * Místo dotazu se do Promise.all předá rovnou prázdná hodnota.
   */
  const visibleCards = getVisibleDashboardCards(wallet.hiddenDashboardCards);

  const showSummary = visibleCards.includes("month-summary");
  const showBudget = visibleCards.includes("budget");
  const showSavingsGoal = visibleCards.includes("savings-goal");

  const [transactions, activeBudget, latestGoal, formOptions] =
    await Promise.all([
      /*
       * Všechny transakce vybraného měsíce
       * slouží pro příjmy, výdaje a bilanci.
       *
       * Výjimky potřebujeme pro samostatný
       * výpočet aktivního rozpočtu.
       */
      showSummary || showBudget
        ? prisma.transaction.findMany({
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
          })
        : [],

      /*
       * Aktivní rozpočet je poslední rozpočet,
       * se kterým uživatel ve vybraném měsíci
       * interagoval.
       */
      showBudget
        ? prisma.budget.findFirst({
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
          })
        : null,

      /*
       * Spořicí cíl je globální.
       * Výběr měsíce jeho celkový stav neomezuje.
       */
      showSavingsGoal
        ? prisma.savingsGoal.findFirst({
            where: { walletId },

            // Vklady a výběry cíle jsou jeho transakce.
            include: { transactions: { select: { type: true, amount: true } } },

            orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
          })
        : null,

      getAddTransactionFormOptions(walletId),
    ]);

  let totalIncome = 0;
  let totalExpenses = 0;

  // Vklady a výběry ze spoření za měsíc – nejsou to příjmy ani výdaje.
  const savingsMovements: { type: string; amount: number }[] = [];

  /*
   * Do rozpočtové karty se započítají výdaje kategorií aktivního
   * rozpočtu; rozpočet bez kategorií sleduje všechny výdaje.
   */
  const activeBudgetCategoryIds =
    activeBudget?.categoryLimits.map((limit) => limit.categoryId) ?? [];

  const budgetSpentByCategory = new Map<string, number>();

  let activeBudgetSpent = 0;

  transactions.forEach((transaction) => {
    const amount = Math.abs(toNumber(transaction.amount));

    if (transaction.type === "income") {
      totalIncome += amount;
      return;
    }

    if (transaction.type !== "expense") {
      savingsMovements.push({ type: transaction.type, amount });
      return;
    }

    /*
     * Celkové výdaje dashboardu zahrnují
     * všechny výdaje vybraného měsíce.
     */
    totalExpenses += amount;

    // Výdaj má kategorii vždy (CHECK v databázi); kontrola je pro TypeScript.
    if (!activeBudget || transaction.categoryId === null) {
      return;
    }

    if (
      !budgetTracksCategory(activeBudgetCategoryIds, transaction.categoryId)
    ) {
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
        spentAmount: roundMoneyAmount(activeBudgetSpent),
        totalAmount: toNumber(activeBudget.totalAmount),

        categories: activeBudget.categoryLimits
          .map((limit) => {
            const limitAmount = toNumber(limit.amount);

            const spentAmount = roundMoneyAmount(
              budgetSpentByCategory.get(limit.categoryId) ?? 0,
            );

            const rawProgress =
              limitAmount > 0
                ? (spentAmount / limitAmount) * 100
                : spentAmount > 0
                  ? 100
                  : 0;

            let status: "safe" | "warning" | "danger" | "neutral" = "neutral";

            if (limitAmount > 0) {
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
              limitAmount,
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
        savedAmount: netSavedAmount(withNumberAmounts(latestGoal.transactions)),
        targetAmount: toNumber(latestGoal.targetAmount),
      }
    : null;

  return {
    monthLabel: period.label,

    visibleCards,

    summary: showSummary
      ? {
          // Součty v JavaScriptu se zaokrouhlují na haléře (0,1 + 0,2 ≠ 0,3).
          income: roundMoneyAmount(totalIncome),
          expenses: roundMoneyAmount(totalExpenses),
          // Bilance je příjmy − výdaje; odložené peníze se ukazují zvlášť.
          balance: roundMoneyAmount(totalIncome - totalExpenses),
          saved: netSavedAmount(savingsMovements),
        }
      : null,

    budget,

    savingsGoal,

    tip: visibleCards.includes("tip")
      ? "Zaznamenávej transakce pravidelně, přehled pak bude co nejpřesnější."
      : null,

    formOptions,
  };
}
