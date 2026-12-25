import type { RecurrenceFrequency } from "@/features/recurring-transactions/types";
import { roundMoneyAmount } from "@/lib/amount";

// Kolikrát za měsíc průměrně nastane platba dané frekvence.
const OCCURRENCES_PER_MONTH: Record<RecurrenceFrequency, number> = {
  daily: 365 / 12,
  weekly: 52 / 12,
  monthly: 1,
  yearly: 1 / 12,
};

/**
 * Přepočte pravidelnou platbu na měsíc, např. týdenních 100 Kč na 433 Kč.
 *
 * Model by to počítal sám a často chybně.
 */
export function monthlyEquivalent(
  amount: number,
  frequency: RecurrenceFrequency,
): number {
  return roundMoneyAmount(amount * OCCURRENCES_PER_MONTH[frequency]);
}
