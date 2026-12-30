import type { Prisma } from "@prisma/client";

import { dateOnlyToUtcDate, type DateOnlyString } from "@/lib/date-only";

import { getImportedRecurringSchedule } from "./recurring-schedule";
import type { ConfirmTransactionImportRowInput } from "./types";
import { isSavingsImportRow } from "./validation";

export interface ImportConfirmationBatch {
  transactions: Prisma.TransactionCreateManyInput[];

  // ID transakcí podle štítku, abychom každý štítek propojili jedním dotazem.
  transactionIdsByTagId: Map<string, string[]>;

  // Pravidelné platby z opakovaných řádků dostanou stejné štítky.
  recurringIdsByTagId: Map<string, string[]>;
  recurringTransactions: Prisma.RecurringTransactionCreateManyInput[];
  recurringOccurrences: Prisma.RecurringTransactionOccurrenceCreateManyInput[];
}

function addToTagGroups(
  groups: Map<string, string[]>,
  tagIds: readonly string[],
  id: string,
): void {
  for (const tagId of tagIds) {
    const ids = groups.get(tagId) ?? [];
    ids.push(id);
    groups.set(tagId, ids);
  }
}

/**
 * Připraví data potvrzovaného importu pro hromadné vložení.
 *
 * `createMany` nevrací ID vložených řádků, proto ID transakcí a plánů
 * generujeme předem (`createId`). Transakce tak propojíme se štítky
 * a s výskyty plánů bez dalších dotazů a počet dotazů nezávisí na počtu
 * řádků.
 */
export function buildImportConfirmationBatch(
  rows: readonly ConfirmTransactionImportRowInput[],
  {
    walletId,
    today,
    importedAt,
    createId,
    savingsGoalNames,
  }: {
    walletId: string;
    today: DateOnlyString;
    importedAt: Date;
    createId: () => string;
    savingsGoalNames: ReadonlyMap<string, string>;
  },
): ImportConfirmationBatch {
  const batch: ImportConfirmationBatch = {
    transactions: [],
    transactionIdsByTagId: new Map(),
    recurringIdsByTagId: new Map(),
    recurringTransactions: [],
    recurringOccurrences: [],
  };

  for (const [index, row] of rows.entries()) {
    const transactionId = createId();
    const isSavingsRow = isSavingsImportRow(row);

    // Vklad nebo výběr patří k cíli spoření, kategorii ani štítky nemá.
    const target = isSavingsRow
      ? { savingsGoalId: row.savingsGoalId }
      : { categoryId: row.categoryId };
    const tagIds = isSavingsRow ? [] : row.tagIds;

    batch.transactions.push({
      id: transactionId,
      walletId,
      amount: row.amount,
      type: row.type,
      date: dateOnlyToUtcDate(row.date),
      note: row.note,

      /*
       * Seznamy řadí transakce dne od naposledy přidané. Každý další řádek
       * je proto o milisekundu starší, aby pořadí odpovídalo výpisu.
       */
      createdAt: new Date(importedAt.getTime() - index),
      ...target,
    });

    addToTagGroups(batch.transactionIdsByTagId, tagIds, transactionId);

    if (row.repeat === "none") {
      continue;
    }

    const schedule = getImportedRecurringSchedule(row.date, row.repeat, today);
    const recurringTransactionId = createId();

    // Pravidelný vklad se jmenuje podle cíle jako vklad založený na Spoření.
    const name = isSavingsRow
      ? (savingsGoalNames.get(row.savingsGoalId) ?? "Pravidelný vklad")
      : (row.note ?? "Opakovaná transakce");

    batch.recurringTransactions.push({
      id: recurringTransactionId,
      walletId,
      name,
      amount: row.amount,
      type: row.type,
      frequency: schedule.frequency,
      anchorDate: schedule.anchorDate,
      nextDate: schedule.nextDate,
      ...target,
    });

    addToTagGroups(batch.recurringIdsByTagId, tagIds, recurringTransactionId);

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
