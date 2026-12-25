import {
  isCategoryIconId,
  type CategoryIconId,
} from "@/features/categories/category-icon-preset";
import { RECURRENCE_FREQUENCY_ADVERBS } from "@/features/recurring-transactions/constants";
import { roundMoneyAmount } from "@/lib/amount";
import { getDefaultColor } from "@/lib/default-colors";
import { formatCurrency, pluralize } from "@/lib/formatters";
import type { SavingsMovementType } from "@/lib/transaction-type";

import type { GoalRecurringDeposit } from "./types";

/*
 * Vklad a výběr nemají kategorii, mezi transakcemi je proto ukazujeme
 * s ikonou spoření a popisem pohybu.
 */
export const SAVINGS_MOVEMENT_ICON: CategoryIconId = "savings";

export const SAVINGS_MOVEMENT_COLOR = getDefaultColor("sky");

export const SAVINGS_MOVEMENT_LABELS: Record<SavingsMovementType, string> = {
  deposit: "Vklad do spoření",
  withdrawal: "Výběr ze spoření",
};

const SAVINGS_MOVEMENT_GOAL_PREFIX: Record<SavingsMovementType, string> = {
  deposit: "Vklad do",
  withdrawal: "Výběr z",
};

/**
 * Vrátí ikonu cíle. Neznámou ikonu, např. odebranou ze sady, nahradí
 * ikonou spoření.
 */
export function parseGoalIconId(icon: string): CategoryIconId {
  return isCategoryIconId(icon) ? icon : SAVINGS_MOVEMENT_ICON;
}

/**
 * Vrátí podnadpis vkladu nebo výběru v seznamu transakcí, aby byl vždy
 * vidět cíl.
 *
 * Bez poznámky je nadpisem řádku název cíle, „Vklad do: Rezerva“ by ho
 * jen opakoval, proto stačí obecné „Vklad do spoření“.
 */
export function savingsMovementSubtitle({
  type,
  goalName,
  hasNote,
  goalDeleted,
}: {
  type: SavingsMovementType;
  goalName: string;
  hasNote: boolean;
  goalDeleted: boolean;
}): string {
  const subtitle =
    hasNote && goalName
      ? `${SAVINGS_MOVEMENT_GOAL_PREFIX[type]}: ${goalName}`
      : SAVINGS_MOVEMENT_LABELS[type];

  return goalDeleted ? `${subtitle} · smazaný cíl` : subtitle;
}

/**
 * Vrátí krátký popis pravidelných vkladů cíle na dlaždici a v detailu.
 *
 * Aktivní vklady se stejnou frekvencí sečteme („3 000 Kč měsíčně“),
 * u různých frekvencí uvedeme jen počet, abychom nepřepočítávali týdny
 * na měsíce. Pozastavené vklady vedle aktivních nepočítáme.
 *
 * @returns `null`, když cíl pravidelný vklad nemá.
 */
export function recurringDepositLabel(
  deposits: readonly GoalRecurringDeposit[],
): string | null {
  if (deposits.length === 0) {
    return null;
  }

  const active = deposits.filter((deposit) => deposit.status === "ACTIVE");

  if (active.length === 0) {
    return "Pozastaveno";
  }

  const frequency = active[0].frequency;

  if (active.some((deposit) => deposit.frequency !== frequency)) {
    return `${active.length} ${pluralize(
      active.length,
      "pravidelný vklad",
      "pravidelné vklady",
      "pravidelných vkladů",
    )}`;
  }

  const total = roundMoneyAmount(
    active.reduce((sum, deposit) => sum + deposit.amount, 0),
  );

  return `${formatCurrency(total)} ${RECURRENCE_FREQUENCY_ADVERBS[frequency]}`;
}
