import type { RecurrenceFrequency } from "./types";

export const RECURRENCE_FREQUENCY_OPTIONS = [
  { value: "daily", label: "Denně" },
  { value: "weekly", label: "Týdně" },
  { value: "monthly", label: "Měsíčně" },
  { value: "yearly", label: "Ročně" },
] as const satisfies readonly { value: RecurrenceFrequency; label: string }[];

// Frekvence do vět, např. „2 000 Kč měsíčně“.
export const RECURRENCE_FREQUENCY_ADVERBS: Record<RecurrenceFrequency, string> =
  { daily: "denně", weekly: "týdně", monthly: "měsíčně", yearly: "ročně" };
