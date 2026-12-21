import { ActionError } from "@/lib/action-result";
import { isMoneyAmount } from "@/lib/amount";
import { dateOnlyToUtcDate, isDateOnlyString } from "@/lib/date-only";
import {
  isTransactionType,
  type TransactionType,
} from "@/lib/transaction-type";

import { NOTE_MAX_LENGTH } from "./constants";

export interface ParsedTransactionInput {
  amount: number;
  type: TransactionType;
  categoryId: string;
  date: Date;
  note: string | null;
  tagIds: string[];
  excludedBudgetIds: string[];
}

// Chybějící seznam je prázdný; duplicity do databáze neposíláme.
function parseIdList(value: unknown, message: string): string[] {
  if (value === undefined || value === null) {
    return [];
  }

  if (
    !Array.isArray(value) ||
    !value.every((id) => typeof id === "string" && id)
  ) {
    throw new ActionError(message);
  }

  return [...new Set(value as string[])];
}

/**
 * Ověří údaje příjmu nebo výdaje a vrátí je v uložitelné podobě.
 *
 * Server action jde zavolat s libovolnými daty, proto ověřujeme i typy
 * hodnot. Zda kategorie a štítky patří do peněženky, ověří až akce
 * v databázové transakci.
 *
 * @throws {ActionError} když některá hodnota není platná.
 */
export function parseTransactionInput(input: unknown): ParsedTransactionInput {
  const data = (input ?? {}) as Record<string, unknown>;

  if (!isMoneyAmount(data.amount)) {
    throw new ActionError(
      "Částka transakce musí být kladné číslo s nejvýše dvěma desetinnými místy.",
    );
  }

  if (!isTransactionType(data.type)) {
    throw new ActionError("Transakce musí být příjem, nebo výdaj.");
  }

  if (typeof data.categoryId !== "string" || !data.categoryId) {
    throw new ActionError("Vyber kategorii transakce.");
  }

  if (typeof data.date !== "string" || !isDateOnlyString(data.date)) {
    throw new ActionError("Vyber platné datum transakce.");
  }

  if (
    data.note !== undefined &&
    data.note !== null &&
    typeof data.note !== "string"
  ) {
    throw new ActionError("Poznámka musí být text.");
  }

  const note = data.note?.trim() || null;

  if (note && note.length > NOTE_MAX_LENGTH) {
    throw new ActionError(
      `Poznámka může mít maximálně ${NOTE_MAX_LENGTH} znaků.`,
    );
  }

  return {
    amount: data.amount,
    type: data.type,
    categoryId: data.categoryId,
    date: dateOnlyToUtcDate(data.date),
    note,
    tagIds: parseIdList(data.tagIds, "Neplatný výběr štítků."),
    excludedBudgetIds: parseIdList(
      data.excludedBudgetIds,
      "Neplatný výběr rozpočtů.",
    ),
  };
}
