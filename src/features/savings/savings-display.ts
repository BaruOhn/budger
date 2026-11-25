import type { CategoryIconId } from "@/features/categories/category-icon-preset";

import { getDefaultColor } from "@/lib/defaultColors";

import type { SavingsMovementType } from "@/lib/transaction-type";

/*
 * Jak se vklad a výběr zobrazí mezi transakcemi. Kategorii nemají,
 * místo ní se ukáže popis pohybu s ikonou spoření.
 */
export const SAVINGS_MOVEMENT_ICON: CategoryIconId = "savings";

export const SAVINGS_MOVEMENT_COLOR = getDefaultColor("sky");

export const SAVINGS_MOVEMENT_LABELS: Record<SavingsMovementType, string> = {
  deposit: "Vklad do spoření",
  withdrawal: "Výběr ze spoření",
};
