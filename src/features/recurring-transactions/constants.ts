import type { RecurrenceFrequency } from "./types";

export const MAX_RECURRING_TRANSACTION_NAME_LENGTH = 50;

export const RECURRENCE_FREQUENCY_OPTIONS = [
  { value: "daily", label: "Denně" },
  { value: "weekly", label: "Týdně" },
  { value: "monthly", label: "Měsíčně" },
  { value: "yearly", label: "Ročně" },
] as const satisfies readonly { value: RecurrenceFrequency; label: string }[];

// Frekvence do vět, např. „2 000 Kč měsíčně“.
export const RECURRENCE_FREQUENCY_ADVERBS: Record<RecurrenceFrequency, string> =
  { daily: "denně", weekly: "týdně", monthly: "měsíčně", yearly: "ročně" };
