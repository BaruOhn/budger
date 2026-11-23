import { ActionError } from "@/lib/action-result";

/*
 * Typ peněžního pohybu – společný pro transakce, kategorie,
 * pravidelné platby i import. V databázi je uložen jako text.
 */
export const TRANSACTION_TYPES = ["income", "expense"] as const;

export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export function isTransactionType(value: unknown): value is TransactionType {
  return value === "income" || value === "expense";
}

/**
 * Ověří typ z databáze nebo z formuláře. Neplatná hodnota
 * se nesmí tiše převést na příjem ani na výdaj.
 */
export function parseTransactionType(value: unknown): TransactionType {
  if (isTransactionType(value)) {
    return value;
  }

  throw new ActionError(`Neplatný typ transakce: ${String(value)}.`);
}
