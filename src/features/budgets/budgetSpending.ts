import { roundMoneyAmount } from "@/lib/amount";

/*
 * Výpočet čerpání rozpočtu na jednom místě. Používá ho stránka rozpočtů
 * i AI asistent, aby asistent vždy viděl stejná čísla jako uživatel.
 */

export interface BudgetSpendingTransaction {
  amount: number;
  categoryId: string;
  budgetExclusions: { budgetId: string }[];
}

interface BudgetForSpending {
  id: string;
  categoryLimits: { categoryId: string }[];
}

/**
 * Sečte výdaje, které se do rozpočtu započítávají.
 *
 * Předané transakce musí být výdaje z období rozpočtu. Započítá se ta,
 * která patří do kategorie rozpočtu a nemá pro něj explicitní výjimku.
 * Rozpočet bez kategorií zatím nesleduje žádné transakce.
 */
export function calculateBudgetSpentAmount(
  budget: BudgetForSpending,
  transactions: BudgetSpendingTransaction[],
): number {
  const budgetCategoryIds = new Set(
    budget.categoryLimits.map((limit) => limit.categoryId),
  );

  const spent = transactions.reduce((sum, transaction) => {
    if (!budgetCategoryIds.has(transaction.categoryId)) {
      return sum;
    }

    const isExcluded = transaction.budgetExclusions.some(
      (exclusion) => exclusion.budgetId === budget.id,
    );

    return isExcluded ? sum : sum + Math.abs(transaction.amount);
  }, 0);

  // Součet desetinných čísel může vyjít o zlomek haléře vedle (0,1 + 0,2).
  return roundMoneyAmount(spent);
}
