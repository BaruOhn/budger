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

/*
 * Pohyby spoření (rozhodnutí 2): vklad odloží peníze stranou do cíle,
 * výběr je vrátí. Nejsou to příjmy ani výdaje a nemají kategorii.
 */
export const SAVINGS_MOVEMENT_TYPES = ["deposit", "withdrawal"] as const;

export type SavingsMovementType = (typeof SAVINGS_MOVEMENT_TYPES)[number];

// Typ libovolné transakce: příjem, výdaj, vklad nebo výběr.
export type TransactionKind = TransactionType | SavingsMovementType;

export function isSavingsMovementType(
  value: unknown,
): value is SavingsMovementType {
  return value === "deposit" || value === "withdrawal";
}

export function parseTransactionKind(value: unknown): TransactionKind {
  if (isTransactionType(value) || isSavingsMovementType(value)) {
    return value;
  }

  throw new ActionError(`Neplatný typ transakce: ${String(value)}.`);
}

/**
 * Zda pohyb přidává peníze peněžence (příjem, výběr ze spoření),
 * nebo je z ní ubírá (výdaj, vklad do spoření).
 */
export function addsToWallet(type: TransactionKind): boolean {
  return type === "income" || type === "withdrawal";
}

/**
 * Příjem a výdaj mají vždy kategorii (hlídá to i CHECK v databázi),
 * Prisma ale sloupec typuje jako nepovinný kvůli vkladům a výběrům.
 * Filtr nad výsledkem dotazu na příjmy/výdaje tak nic neodebere,
 * jen TypeScriptu potvrdí, že kategorie existuje.
 */
export function hasCategory<T extends { categoryId: string | null }>(
  transaction: T,
): transaction is T & { categoryId: string } & (T extends { category: infer C }
    ? { category: NonNullable<C> }
    : unknown) {
  return (
    transaction.categoryId !== null &&
    (!("category" in transaction) || transaction.category !== null)
  );
}
