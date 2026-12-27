import type { Prisma } from "@prisma/client";

import { roundMoneyAmount } from "@/lib/amount";

/*
 * Pravidla rozpočtu na jednom místě, aby stránka rozpočtů, Přehled,
 * tipy, okno transakce i asistent počítaly stejně. Pravidlo je tu dvakrát:
 * jako filtr načtených transakcí a jako podmínka dotazu do databáze.
 * Soubor neimportuje nic serverového (z Prismy jen typy), takže ho může
 * použít i komponenta v prohlížeči.
 */

/**
 * Zjistí, jestli rozpočet sleduje výdaje dané kategorie.
 *
 * Rozpočet bez kategorií je celkový a sleduje všechny výdaje měsíce,
 * rozpočet s kategoriemi jen ty vybrané.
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
 * Vybere výdaje, které se do rozpočtu započítávají.
 *
 * Předané transakce musí být výdaje z období rozpočtu. Započítáme ty,
 * které rozpočet sleduje (`budgetTracksCategory`) a nemají pro něj
 * výjimku.
 */
export function filterBudgetTransactions<T extends BudgetSpendingTransaction>(
  budget: BudgetForSpending,
  transactions: readonly T[],
): T[] {
  const budgetCategoryIds = budget.categoryLimits.map(
    (limit) => limit.categoryId,
  );

  return transactions.filter(
    (transaction) =>
      budgetTracksCategory(budgetCategoryIds, transaction.categoryId) &&
      !transaction.budgetExclusions.some(
        (exclusion) => exclusion.budgetId === budget.id,
      ),
  );
}

/**
 * Sečte výdaje, které se do rozpočtu započítávají
 * (`filterBudgetTransactions`).
 */
export function calculateBudgetSpentAmount(
  budget: BudgetForSpending,
  transactions: readonly BudgetSpendingTransaction[],
): number {
  const spent = filterBudgetTransactions(budget, transactions).reduce(
    (sum, transaction) => sum + Math.abs(transaction.amount),
    0,
  );

  // Součet desetinných čísel může vyjít o zlomek haléře vedle (0,1 + 0,2).
  return roundMoneyAmount(spent);
}

/**
 * Sečte útratu podle ID kategorie. Transakce musí být už vybrané přes
 * `filterBudgetTransactions`; kategorie bez útraty ve výsledku chybí.
 */
export function sumSpentByCategory(
  transactions: readonly { amount: number; categoryId: string }[],
): Map<string, number> {
  const spentByCategory = new Map<string, number>();

  for (const { amount, categoryId } of transactions) {
    spentByCategory.set(
      categoryId,
      roundMoneyAmount(
        (spentByCategory.get(categoryId) ?? 0) + Math.abs(amount),
      ),
    );
  }

  return spentByCategory;
}

interface BudgetScope {
  id: string;
  walletId: string;
  startDate: Date;
  endDate: Date;
  categoryLimits: readonly { categoryId: string }[];
}

/**
 * Vrátí podmínku dotazu na výdaje, které rozpočet sleduje: z jeho období
 * a kategorií (celkový rozpočet všechny). Vyřazené transakce zahrnuje,
 * detail rozpočtu je ukazuje s vypnutým přepínačem.
 */
export function budgetTrackedExpensesWhere(
  budget: BudgetScope,
): Prisma.TransactionWhereInput {
  const categoryIds = budget.categoryLimits.map((limit) => limit.categoryId);

  return {
    walletId: budget.walletId,
    type: "expense",
    date: { gte: budget.startDate, lt: budget.endDate },
    ...(categoryIds.length > 0 && { categoryId: { in: categoryIds } }),
  };
}

/**
 * Vrátí podmínku dotazu na výdaje, které se do rozpočtu započítávají:
 * sledované (`budgetTrackedExpensesWhere`) a bez výjimky pro tento rozpočet.
 * Odpovídá `filterBudgetTransactions`.
 */
export function budgetCountedExpensesWhere(
  budget: BudgetScope,
): Prisma.TransactionWhereInput {
  return {
    ...budgetTrackedExpensesWhere(budget),
    budgetExclusions: { none: { budgetId: budget.id } },
  };
}
