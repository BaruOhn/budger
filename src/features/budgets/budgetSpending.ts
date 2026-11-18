import { roundMoneyAmount } from "@/lib/amount";

/*
 * Pravidla rozpočtu na jednom místě. Používá je stránka rozpočtů,
 * přehled, formulář transakce i AI asistent, aby všude vycházela
 * stejná čísla.
 *
 * Soubor neimportuje nic serverového, takže ho může použít
 * i komponenta v prohlížeči.
 */

/**
 * Zda rozpočet sleduje výdaje dané kategorie.
 *
 * Rozpočet bez kategorií je celkový: sleduje všechny výdaje měsíce
 * (rozhodnutí 3 v TODO). Rozpočet s kategoriemi sleduje jen ty vybrané.
 */
export function budgetTracksCategory(
  budgetCategoryIds: readonly string[],
  categoryId: string,
): boolean {
  return (
    budgetCategoryIds.length === 0 || budgetCategoryIds.includes(categoryId)
  );
}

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
 * kterou rozpočet sleduje (`budgetTracksCategory`) a nemá pro něj
 * explicitní výjimku.
 */
export function calculateBudgetSpentAmount(
  budget: BudgetForSpending,
  transactions: BudgetSpendingTransaction[],
): number {
  const budgetCategoryIds = budget.categoryLimits.map(
    (limit) => limit.categoryId,
  );

  const spent = transactions.reduce((sum, transaction) => {
    if (!budgetTracksCategory(budgetCategoryIds, transaction.categoryId)) {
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
