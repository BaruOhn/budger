import { budgetTracksCategory } from "@/features/budgets/budget-spending";
import { isDateOnlyString } from "@/lib/date-only";
import type { MonthKey } from "@/lib/month-period";

import type { TransactionType } from "./types";

/**
 * Vrátí rozpočty, do kterých se transakce sama započítá: výdaj
 * ve stejném měsíci a v kategorii, kterou rozpočet sleduje (rozpočet
 * bez kategorií sleduje všechny).
 *
 * Okno transakce u nich nabízí vypínač, kterým jde transakci z rozpočtu
 * vyjmout.
 */
export function findEligibleBudgets<
  T extends { month: MonthKey; categoryIds: readonly string[] },
>(
  budgets: readonly T[],
  transaction: { type: TransactionType; date: string; categoryId: string },
): T[] {
  if (
    transaction.type !== "expense" ||
    !transaction.categoryId ||
    !isDateOnlyString(transaction.date)
  ) {
    return [];
  }

  const month = transaction.date.slice(0, 7);

  return budgets.filter(
    (budget) =>
      budget.month === month &&
      budgetTracksCategory(budget.categoryIds, transaction.categoryId),
  );
}
