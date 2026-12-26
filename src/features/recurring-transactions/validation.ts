import { ActionError } from "@/lib/action-result";
import { isMoneyAmount } from "@/lib/amount";
import { dateOnlyToUtcDate, isDateOnlyString } from "@/lib/date-only";
import { parseIdList } from "@/lib/id-list";
import { parseTransactionType } from "@/lib/transaction-type";

import { MAX_RECURRING_TRANSACTION_NAME_LENGTH } from "./constants";
import { parseRecurrenceFrequency } from "./recurrence";
import type { RecurrenceFrequency, TransactionType } from "./types";

export interface ParsedRecurringSchedule {
  amount: number;
  frequency: RecurrenceFrequency;
  nextDate: Date;

  // Při úpravě `undefined` ukončení zachová, `null` znamená bez ukončení.
  endsAt: Date | null | undefined;
}

export interface ParsedRecurringTransactionInput extends ParsedRecurringSchedule {
  name: string;
  type: TransactionType;
  categoryId: string;
  tagIds: string[];
}

export interface ParsedRecurringDepositInput extends ParsedRecurringSchedule {
  goalId: string;
}

/*
 * Plán může začít i skončit kdykoli v budoucnu, rozsah data proto
 * neomezujeme. Že první termín není v minulosti, ověří akce podle
 * dneška a podle toho, zda jde o nový plán.
 */
function parseScheduleDate(value: unknown, message: string): Date {
  if (typeof value !== "string" || !isDateOnlyString(value)) {
    throw new ActionError(message);
  }

  return dateOnlyToUtcDate(value);
}

function parseSchedule(data: Record<string, unknown>): ParsedRecurringSchedule {
  if (!isMoneyAmount(data.amount)) {
    throw new ActionError(
      "Částka musí být kladné číslo s nejvýše dvěma desetinnými místy.",
    );
  }

  return {
    amount: data.amount,
    frequency: parseRecurrenceFrequency(data.frequency),
    nextDate: parseScheduleDate(data.nextDate, "Vyber platné datum."),
    endsAt:
      data.endsAt === undefined || data.endsAt === null
        ? data.endsAt
        : parseScheduleDate(data.endsAt, "Vyber platné datum ukončení."),
  };
}

/**
 * Ověří údaje pravidelné platby a vrátí je v uložitelné podobě.
 *
 * Server action jde zavolat s libovolnými daty, proto ověřujeme i typy
 * hodnot. Zda kategorie a štítky patří do peněženky, ověří až akce
 * v databázové transakci.
 *
 * @throws {ActionError} když některá hodnota není platná.
 */
export function parseRecurringTransactionInput(
  input: unknown,
): ParsedRecurringTransactionInput {
  const data = (input ?? {}) as Record<string, unknown>;
  const name = typeof data.name === "string" ? data.name.trim() : "";

  if (!name) {
    throw new ActionError("Název pravidelné platby je povinný.");
  }

  if (name.length > MAX_RECURRING_TRANSACTION_NAME_LENGTH) {
    throw new ActionError(
      `Název pravidelné platby může mít maximálně ${MAX_RECURRING_TRANSACTION_NAME_LENGTH} znaků.`,
    );
  }

  if (typeof data.categoryId !== "string" || !data.categoryId) {
    throw new ActionError("Vyber kategorii pravidelné platby.");
  }

  return {
    ...parseSchedule(data),
    name,
    type: parseTransactionType(data.type),
    categoryId: data.categoryId,
    tagIds: parseIdList(data.tagIds, "Neplatný výběr štítků."),
  };
}

/**
 * Ověří údaje pravidelného vkladu. Zda cíl v peněžence je, ověří až
 * akce v databázové transakci.
 *
 * @throws {ActionError} když některá hodnota není platná.
 */
export function parseRecurringDepositInput(
  input: unknown,
): ParsedRecurringDepositInput {
  const data = (input ?? {}) as Record<string, unknown>;

  if (typeof data.goalId !== "string" || !data.goalId) {
    throw new ActionError("Vyber cíl spoření.");
  }

  return { ...parseSchedule(data), goalId: data.goalId };
}
