import type { CategoryIconId } from "@/features/categories/category-icon-preset";

import { getDefaultColor } from "@/lib/default-colors";

import type { SavingsMovementType } from "@/lib/transaction-type";
import { roundMoneyAmount } from "@/lib/amount";
import { formatCurrency, pluralize } from "@/lib/formatters";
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

export const FREQUENCY_ADVERBS: Record<RecurrenceFrequency, string> = {
  daily: "denně",
  weekly: "týdně",
  monthly: "měsíčně",
  yearly: "ročně",
};

/**
 * Krátký popis pravidelných vkladů cíle (SAV-6) na dlaždici a v detailu:
 * - jeden aktivní vklad: „2 000 Kč měsíčně“,
 * - víc aktivních se stejnou frekvencí: součet („3 000 Kč měsíčně“),
 * - různé frekvence: jen počet („2 pravidelné vklady“) – bez
 *   přibližných přepočtů mezi týdny a měsíci,
 * - všechny pozastavené: „Pozastaveno“.
 * Pozastavené vklady se vedle aktivních nepočítají. Bez vkladů `null`.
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

  return `${formatCurrency(total)} ${FREQUENCY_ADVERBS[frequency]}`;
}
