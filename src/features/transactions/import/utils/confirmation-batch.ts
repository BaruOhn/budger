// Jen typy: funkce zůstane čistá a testovatelná bez Prisma klienta.
import type { Prisma } from "@prisma/client";

import { dateOnlyToUtcDate, type DateOnlyString } from "@/lib/date-only";

import type { ConfirmTransactionImportRowInput } from "../types";

import { isSavingsImportRow } from "../validation";

import { getImportedRecurringSchedule } from "./recurring-schedule";

export interface ImportConfirmationBatch {
  transactions: Prisma.TransactionCreateManyInput[];

  // ID transakcí podle štítku – štítek se propojí jedním dotazem.
  transactionIdsByTagId: Map<string, string[]>;

  // Pravidelné platby z opakovaných řádků dostanou stejné štítky.
  recurringIdsByTagId: Map<string, string[]>;

  recurringTransactions: Prisma.RecurringTransactionCreateManyInput[];

  recurringOccurrences: Prisma.RecurringTransactionOccurrenceCreateManyInput[];
}

/**
 * Připraví data potvrzovaného importu pro hromadné vložení.
 *
 * `createMany` nevrací ID vložených řádků, proto se ID transakcí
 * a plánů generují předem (`createId`). Díky tomu lze transakce
 * propojit se štítky a s výskyty plánů bez dalších dotazů
 * a počet dotazů nezávisí na počtu řádků.
 */
export function buildImportConfirmationBatch(
  rows: readonly ConfirmTransactionImportRowInput[],
  {
    walletId,
    today,
    createId,
  }: { walletId: string; today: DateOnlyString; createId: () => string },
): ImportConfirmationBatch {
  const batch: ImportConfirmationBatch = {
    transactions: [],
    transactionIdsByTagId: new Map(),
    recurringIdsByTagId: new Map(),
    recurringTransactions: [],
    recurringOccurrences: [],
  };

  for (const row of rows) {
    const transactionId = createId();

    // Vklad nebo výběr: patří k cíli spoření, kategorii ani štítky nemá.
    if (isSavingsImportRow(row)) {
      batch.transactions.push({
        id: transactionId,
        walletId,
        amount: row.amount,
        type: row.type,
        date: dateOnlyToUtcDate(row.date),
        note: row.note,
        savingsGoalId: row.savingsGoalId,
      });

      continue;
    }

    batch.transactions.push({
      id: transactionId,
      walletId,
      amount: row.amount,
      type: row.type,
      date: dateOnlyToUtcDate(row.date),
      note: row.note,
      categoryId: row.categoryId,
    });

    for (const tagId of row.tagIds) {
      const transactionIds = batch.transactionIdsByTagId.get(tagId) ?? [];

      transactionIds.push(transactionId);

      batch.transactionIdsByTagId.set(tagId, transactionIds);
    }

    if (row.repeat === "none") {
      continue;
    }

    const schedule = getImportedRecurringSchedule(row.date, row.repeat, today);

    const recurringTransactionId = createId();

    batch.recurringTransactions.push({
      id: recurringTransactionId,
      walletId,
      name: row.note ?? "Opakovaná transakce",
      amount: row.amount,
      type: row.type,
      frequency: schedule.frequency,
      anchorDate: schedule.anchorDate,
      /*
       * První importovaný výskyt je už provedený,
       * nextDate míří až na termín po dnešku.
       */
      nextDate: schedule.nextDate,
      categoryId: row.categoryId,
    });

    for (const tagId of row.tagIds) {
      const recurringIds = batch.recurringIdsByTagId.get(tagId) ?? [];

      recurringIds.push(recurringTransactionId);

      batch.recurringIdsByTagId.set(tagId, recurringIds);
    }

    // Importovaná transakce je již vytvořený výskyt plánu.
    batch.recurringOccurrences.push({
      scheduledDate: schedule.anchorDate,
      status: "GENERATED",
      recurringTransactionId,
      transactionId,
    });
  }

  return batch;
}
