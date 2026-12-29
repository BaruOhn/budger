import { ActionError } from "@/lib/action-result";

// V databázi je typ uložený jako text, proto ho při čtení i zápisu ověřujeme.
export const TRANSACTION_TYPES = ["income", "expense"] as const;

export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export function isTransactionType(value: unknown): value is TransactionType {
  return TRANSACTION_TYPES.includes(value as TransactionType);
}

/**
 * Ověří typ příjem/výdaj z databáze nebo z formuláře.
 *
 * Neplatnou hodnotu nesmíme tiše převést na příjem ani na výdaj (částka by
 * se započítala s opačným znaménkem).
 *
 * @throws {ActionError} Neplatný typ.
 */
export function parseTransactionType(value: unknown): TransactionType {
  if (isTransactionType(value)) {
    return value;
  }

  throw new ActionError(`Neplatný typ transakce: ${String(value)}.`);
}

/*
 * Vklad a výběr ze spoření nejsou příjmy ani výdaje (peníze jen přesouvají
 * mezi peněženkou a cílem), proto nemají kategorii.
 */
const SAVINGS_MOVEMENT_TYPES = ["deposit", "withdrawal"] as const;

export type SavingsMovementType = (typeof SAVINGS_MOVEMENT_TYPES)[number];

export type TransactionKind = TransactionType | SavingsMovementType;

export function isSavingsMovementType(
  value: unknown,
): value is SavingsMovementType {
  return SAVINGS_MOVEMENT_TYPES.includes(value as SavingsMovementType);
}

/**
 * Ověří typ libovolné transakce včetně vkladu a výběru.
 *
 * @throws {ActionError} Neplatný typ.
 */
export function parseTransactionKind(value: unknown): TransactionKind {
  if (isTransactionType(value) || isSavingsMovementType(value)) {
    return value;
  }

  throw new ActionError(`Neplatný typ transakce: ${String(value)}.`);
}

/** Zjistí, zda pohyb peníze do peněženky přidává (příjem, výběr ze spoření). */
export function addsToWallet(type: TransactionKind): boolean {
  return type === "income" || type === "withdrawal";
}

/*
 * V databázi je částka vždy kladná a směr určuje typ. Vklad a výběr mají
 * pro peněženku opačné znaménko než pro cíl spoření, proto dvě funkce.
 */

/** Vrátí částku se znaménkem podle toho, jak změní volné peníze peněženky. */
export function signedForWallet(type: TransactionKind, amount: number): number {
  return addsToWallet(type) ? amount : -amount;
}

/** Vrátí částku se znaménkem podle toho, jak změní naspořené peníze v cíli. */
export function signedForGoal(
  type: SavingsMovementType,
  amount: number,
): number {
  return type === "deposit" ? amount : -amount;
}

/*
 * Druh částky pro její barvu. Rozpočet nebo cíl nejsou pohybem peněz,
 * jejich částka je proto neutrální.
 */
export type AmountTone = "income" | "expense" | "savings" | "neutral";

/**
 * Vrátí druh částky z pohledu peněženky. Vklad a výběr nejsou příjem ani
 * výdaj, mají proto vlastní barvu a směr říká jen znaménko.
 */
export function walletAmountTone(type: TransactionKind): AmountTone {
  return isSavingsMovementType(type) ? "savings" : type;
}

/**
 * Zúží typ transakce na takovou, která má kategorii.
 *
 * Příjem a výdaj kategorii mají vždy, Prisma ale sloupec typuje jako
 * nepovinný kvůli vkladům a výběrům.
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
