import { roundMoneyAmount } from "@/lib/amount";
import { formatCurrency, formatExactCurrency } from "@/lib/formatters";

export interface BudgetRemainingLabel {
  text: string;

  // Čerpání přesáhlo limit (text se zvýrazní jako chyba).
  isOver: boolean;
}

/**
 * Částka s haléři jen tehdy, když nejde o celé koruny. Jinak by
 * překročení o 0,30 Kč zaokrouhlené na koruny ukázalo „0 Kč“.
 */
/**
 * Text pod čerpáním rozpočtu nebo kategorie: kolik zbývá, že je limit
 * přesně vyčerpaný, nebo o kolik je překročený.
 */
export function getBudgetRemainingLabel(
  spent: number,
  limit: number,
): BudgetRemainingLabel {
  const remaining = roundMoneyAmount(limit - spent);

  if (remaining < 0) {
    return {
      text: `překročeno o ${formatExactCurrency(-remaining)}`,
      isOver: true,
    };
  }

  if (remaining === 0 && spent > 0) {
    return { text: "vyčerpáno", isOver: false };
  }

  return { text: `zbývá ${formatCurrency(remaining)}`, isOver: false };
}
