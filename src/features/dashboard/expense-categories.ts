import type { CategoryIconId } from "@/features/categories/category-icon-preset";
import { roundMoneyAmount } from "@/lib/amount";

// Kolik největších kategorií má vlastní řádek, zbytek sečteme do „Ostatní“.
const EXPENSE_CATEGORY_LIMIT = 5;

export interface ExpenseCategoryInfo {
  id: string;
  name: string;
  color: string;
  icon: CategoryIconId;
}

export interface ExpenseCategoryShare {
  // `null` u souhrnného řádku „Ostatní“, na který nejde prokliknout.
  category: ExpenseCategoryInfo | null;
  amount: number;

  // Zaokrouhlený podíl na výdajích měsíce v procentech.
  percent: number;
}

/**
 * Sestaví řádky karty Výdaje podle kategorií: `limit` největších
 * kategorií a součet zbytku jako „Ostatní“.
 *
 * Útrata může přijít v libovolném pořadí, kategorie bez útraty vynecháme.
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
