import { roundMoneyAmount } from "@/lib/amount";

/*
 * Karta „Výdaje podle kategorií“ na Přehledu (rozhodnutí 18):
 * největší kategorie výdajů měsíce a součet ostatních.
 */

// Kolik největších kategorií má vlastní řádek; zbytek je „Ostatní“.
export const EXPENSE_CATEGORY_LIMIT = 5;

export interface ExpenseCategoryInfo {
  id: string;
  name: string;
  color: string;
  icon: string;
}

export interface ExpenseCategoryShare {
  // null = souhrnný řádek „Ostatní“ (nejde na něj prokliknout).
  category: ExpenseCategoryInfo | null;
  amount: number;

  // Podíl na výdajích měsíce v procentech (zaokrouhlený).
  percent: number;
}

/**
 * Z útraty podle kategorií (v libovolném pořadí) sestaví řádky karty:
 * `limit` největších kategorií a součet zbytku jako „Ostatní“.
 * Kategorie bez útraty se vynechají.
 */
export function buildExpenseCategoryShares(
  totals: readonly { categoryId: string; amount: number }[],
  categories: readonly ExpenseCategoryInfo[],
  limit = EXPENSE_CATEGORY_LIMIT,
): ExpenseCategoryShare[] {
  const categoryById = new Map(categories.map((item) => [item.id, item]));

  const sorted = totals
    .filter((total) => total.amount > 0 && categoryById.has(total.categoryId))
    .sort((a, b) => b.amount - a.amount);

  const total = sorted.reduce((sum, item) => sum + item.amount, 0);

  const percentOf = (amount: number) =>
    total > 0 ? Math.round((amount / total) * 100) : 0;

  const shares: ExpenseCategoryShare[] = sorted
    .slice(0, limit)
    .map((item) => ({
      category: categoryById.get(item.categoryId) ?? null,
      amount: roundMoneyAmount(item.amount),
      percent: percentOf(item.amount),
    }));

  const rest = roundMoneyAmount(
    sorted.slice(limit).reduce((sum, item) => sum + item.amount, 0),
  );

  if (rest > 0) {
    shares.push({ category: null, amount: rest, percent: percentOf(rest) });
  }

  return shares;
}
