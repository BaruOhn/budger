import type { CategoryIconId } from "@/features/categories/category-icon-preset";

import { getDefaultColor } from "@/lib/defaultColors";

import type { SavingsMovementType } from "@/lib/transaction-type";
import { formatCurrency } from "@/lib/formatters";
import type { RecurrenceFrequency } from "@/features/recurring-transactions/types";

import type { GoalRecurringDeposit } from "./types";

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

const SAVINGS_MOVEMENT_GOAL_PREFIX: Record<SavingsMovementType, string> = {
  deposit: "Vklad do",
  withdrawal: "Výběr z",
};

/**
 * Podnadpis vkladu nebo výběru v seznamu transakcí (SAV-4): aby byl
 * vždy vidět cíl. Nadpis řádku je poznámka, a když chybí, název cíle –
 * pak by „Vklad do: Rezerva“ pod „Rezerva“ jen opakovalo název,
 * proto stačí obecné „Vklad do spoření“.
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

const FREQUENCY_ADVERBS: Record<RecurrenceFrequency, string> = {
  daily: "denně",
  weekly: "týdně",
  monthly: "měsíčně",
  yearly: "ročně",
};

/**
 * Krátký popis pravidelného vkladu cíle (SAV-6), např. „2 000 Kč
 * měsíčně“; pozastavený plán jen „Pozastaveno“.
 */
export function recurringDepositLabel(deposit: GoalRecurringDeposit): string {
  if (deposit.status === "PAUSED") {
    return "Pozastaveno";
  }

  return `${formatCurrency(deposit.amount)} ${FREQUENCY_ADVERBS[deposit.frequency]}`;
}
