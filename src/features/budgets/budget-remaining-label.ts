import { roundMoneyAmount } from "@/lib/amount";
import { formatCurrency } from "@/lib/formatters";

export interface BudgetRemainingLabel {
  text: string;

  // Čerpání přesáhlo limit, text zvýrazníme jako chybu.
  isOver: boolean;
}

/**
 * Vrátí text pod čerpáním rozpočtu nebo kategorie: kolik zbývá, že je
 * limit přesně vyčerpaný, nebo o kolik je překročený.
 */
export function getBudgetRemainingLabel(
  spent: number,
  limit: number,
): BudgetRemainingLabel {
  const remaining = roundMoneyAmount(limit - spent);

  if (remaining < 0) {
    return { text: `překročeno o ${formatCurrency(-remaining)}`, isOver: true };
  }

  if (remaining === 0 && spent > 0) {
    return { text: "vyčerpáno", isOver: false };
  }

  return { text: `zbývá ${formatCurrency(remaining)}`, isOver: false };
}
