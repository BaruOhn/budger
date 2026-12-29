import type { AmountTone } from "@/lib/transaction-type";

// Výdaj má běžnou barvu textu, červenou vyhrazujeme pro problém.
export const AMOUNT_TONE_CLASS: Record<AmountTone, string> = {
  income: "text-success",
  expense: "text-foreground",
  savings: "text-info",
  neutral: "text-foreground",
};
