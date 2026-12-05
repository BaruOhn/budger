"use server";

import { parseTransactionType } from "@/lib/transaction-type";
import { ActionError, runAction } from "@/lib/action-result";
import { isMoneyAmount } from "@/lib/amount";

import {
  RecurringOccurrenceStatus,
  RecurringTransactionStatus,
} from "@prisma/client";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";

import { runTransactionWithRetry } from "@/lib/prisma-transaction";

import { lockWalletRow } from "@/lib/row-lock";

import { requireUsableCategories } from "@/features/categories/usable-categories";
import { requireUsableTags } from "@/features/tags/usable-tags";

import { requireWalletAccess } from "@/lib/auth-utils";

import { dateOnlyToUtcDate, dateToDateOnlyInTimeZone } from "@/lib/dateOnly";

import { HISTORY_TIME_ZONE } from "@/lib/history/period";

import { MAX_RECURRING_TRANSACTION_NAME_LENGTH } from "./constants";

import type {
  RecurrenceFrequency,
  TransactionType,
  SaveRecurringTransactionInput,
  UpdateRecurringTransactionInput,
} from "./types";

import {
  getDueOccurrenceSchedule,
  parseRecurrenceFrequency,
} from "./recurrence";

interface ValidatedRecurringInput {
  name: string;
  amount: number;
  type: TransactionType;
  frequency: RecurrenceFrequency;
  categoryId: string;
  nextDate: Date;
  endsAt: Date | null | undefined;
  tagIds: string[];
}

function normalizeName(name: string): string {
  const normalized = name.trim();

  if (!normalized) {
    throw new ActionError("Název pravidelné platby je povinný.");
  }

  if (normalized.length > MAX_RECURRING_TRANSACTION_NAME_LENGTH) {
    throw new ActionError(
      `Název pravidelné platby může mít maximálně ${MAX_RECURRING_TRANSACTION_NAME_LENGTH} znaků.`,
    );
  }

  return normalized;
}

function validateAmount(amount: number): void {
  if (!isMoneyAmount(amount)) {
    throw new ActionError(
      "Částka musí být kladné číslo s nejvýše dvěma desetinnými místy.",
    );
  }
}

function parseOptionalEndDate(
  value: SaveRecurringTransactionInput["endsAt"],
): Date | null | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return null;
  }

  return dateOnlyToUtcDate(value);
}

function assertEndDateNotBefore(endsAt: Date | null, minimumDate: Date): void {
  if (endsAt && endsAt.getTime() < minimumDate.getTime()) {
    throw new ActionError(
      "Datum ukončení nesmí být před prvním výskytem pravidelné transakce.",
    );
  }
}

function validateInput(
  data: SaveRecurringTransactionInput | UpdateRecurringTransactionInput,
): ValidatedRecurringInput {
  const name = normalizeName(data.name);

  validateAmount(data.amount);

  return {
    name,
    amount: data.amount,
    type: parseTransactionType(data.type),
    frequency: parseRecurrenceFrequency(data.frequency),
    categoryId: data.categoryId,
    nextDate: dateOnlyToUtcDate(data.nextDate),
    endsAt: parseOptionalEndDate(data.endsAt),
    tagIds: Array.from(new Set(data.tagIds ?? [])),
  };
}

function revalidateRecurringViews(walletId: string): void {
  revalidatePath(`/${walletId}/transakce/pravidelne`);
}

/** Dnešní datum v časovém pásmu aplikace. */
function getToday(): Date {
  return dateOnlyToUtcDate(
    dateToDateOnlyInTimeZone(new Date(), HISTORY_TIME_ZONE),
  );
}

export async function createRecurringTransaction(
  walletId: string,
  data: SaveRecurringTransactionInput,
) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const validated = validateInput(data);

    /*
     * Stejně jako trvalý příkaz v bance může plán
     * začít nejdříve dnes – zpětně se nic nevytváří.
     */
    if (validated.nextDate.getTime() < getToday().getTime()) {
      throw new ActionError("První výskyt nemůže být v minulosti.");
    }

    const endsAt = validated.endsAt ?? null;

    /*
     * Poslední výskyt může nastat právě
     * v den endsAt, datum je tedy inkluzivní.
     */
    assertEndDateNotBefore(endsAt, validated.nextDate);

    await runTransactionWithRetry(async (tx) => {
      await requireUsableCategories(tx, walletId, [
        { categoryId: validated.categoryId, type: validated.type },
      ]);

      await requireUsableTags(tx, walletId, validated.tagIds);

      return tx.recurringTransaction.create({
        data: {
          walletId,

          name: validated.name,

          amount: validated.amount,

          type: validated.type,

          frequency: validated.frequency,

          categoryId: validated.categoryId,

          anchorDate: validated.nextDate,

          nextDate: validated.nextDate,

          endsAt,

          status: RecurringTransactionStatus.ACTIVE,

          tags: { connect: validated.tagIds.map((tagId) => ({ id: tagId })) },
        },
      });
    });

    revalidateRecurringViews(walletId);
  });
}

export async function updateRecurringTransaction(
  walletId: string,
  id: string,
  data: UpdateRecurringTransactionInput,
) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const validated = validateInput(data);

    const today = getToday();

    await runTransactionWithRetry(async (tx) => {
      /*
       * Zámek: souběžné dogenerování plateb buď doběhne dřív
       * (kontroly níže pak vidí jím vytvořené výskyty), nebo
       * počká a při změně harmonogramu plán přeskočí, protože
       * nextDate už neodpovídá.
       */
      await lockWalletRow(tx, "recurringTransaction", walletId, id);

      const existing = await tx.recurringTransaction.findFirst({
        where: { id, walletId },

        select: {
          id: true,
          status: true,
          frequency: true,
          anchorDate: true,
          nextDate: true,
          endsAt: true,
          tags: { select: { id: true } },
        },
      });

      if (!existing) {
        throw new ActionError("Pravidelná transakce nebyla nalezena.");
      }

      await requireUsableCategories(tx, walletId, [
        { categoryId: validated.categoryId, type: validated.type },
      ]);

      // Archivovaný štítek, který plán už má, může zůstat.
      await requireUsableTags(tx, walletId, validated.tagIds, {
        allowArchived: new Set(existing.tags.map((tag) => tag.id)),
      });

      const scheduleChanged =
        existing.frequency !== validated.frequency ||
        existing.nextDate.getTime() !== validated.nextDate.getTime();

      const nextEndsAt =
        validated.endsAt === undefined ? existing.endsAt : validated.endsAt;

      if (scheduleChanged) {
        if (validated.nextDate.getTime() < today.getTime()) {
          throw new ActionError("Nový harmonogram nemůže začínat v minulosti.");
        }

        const latestOccurrence =
          await tx.recurringTransactionOccurrence.findFirst({
            where: { recurringTransactionId: existing.id },

            orderBy: { scheduledDate: "desc" },

            select: { scheduledDate: true },
          });

        if (
          latestOccurrence &&
          validated.nextDate.getTime() <=
            latestOccurrence.scheduledDate.getTime()
        ) {
          throw new ActionError(
            "Nový další výskyt musí následovat až po posledním zpracovaném termínu.",
          );
        }

        assertEndDateNotBefore(nextEndsAt, validated.nextDate);
      } else {
        /*
         * Bez změny harmonogramu zachováme
         * původní kotvu. To je důležité
         * například pro měsíční platbu
         * vytvořenou 31. dne.
         */
        assertEndDateNotBefore(nextEndsAt, existing.anchorDate);
      }

      const effectiveNextDate = scheduleChanged
        ? validated.nextDate
        : existing.nextDate;

      /*
       * Plán bez dalšího termínu by se hned smazal. Úpravou ho
       * neodstraníme potichu – na to slouží tlačítko Odstranit.
       */
      if (
        nextEndsAt !== null &&
        nextEndsAt.getTime() < effectiveNextDate.getTime()
      ) {
        throw new ActionError(
          "Do tohoto data ukončení už žádná platba nezbývá. Pokud ji už nechceš, pravidelnou platbu odstraň.",
        );
      }

      return tx.recurringTransaction.update({
        where: { id: existing.id },

        data: {
          name: validated.name,
          amount: validated.amount,
          type: validated.type,
          categoryId: validated.categoryId,

          tags: { set: validated.tagIds.map((tagId) => ({ id: tagId })) },

          ...(scheduleChanged
            ? {
                /*
                 * Změněný další výskyt se
                 * stává novou kotvou pouze
                 * pro budoucí harmonogram.
                 */
                frequency: validated.frequency,

                anchorDate: validated.nextDate,

                nextDate: validated.nextDate,
              }
            : {}),

          ...(validated.endsAt !== undefined
            ? { endsAt: validated.endsAt }
            : {}),
        },
      });
    });

    revalidateRecurringViews(walletId);
  });
}

export async function pauseRecurringTransaction(walletId: string, id: string) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const existing = await prisma.recurringTransaction.findFirst({
      where: { id, walletId },
    });

    if (!existing) {
      throw new ActionError("Pravidelná transakce nebyla nalezena.");
    }

    /*
     * Akce je idempotentní.
     */
    if (existing.status === RecurringTransactionStatus.PAUSED) {
      return existing;
    }

    await prisma.recurringTransaction.update({
      where: { id: existing.id },

      data: { status: RecurringTransactionStatus.PAUSED },
    });

    revalidateRecurringViews(walletId);
  });
}

export async function resumeRecurringTransaction(walletId: string, id: string) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    /*
     * Termíny splatné právě dnes se při obnovení
     * rovněž považují za součást uplynulé pauzy.
     */
    const targetDate = getToday();

    const result = await runTransactionWithRetry(async (tx) => {
      /*
       * Zámek: opakované obnovení (např. dvojklik) počká
       * a pak už uvidí aktivní plán – skončí bez chyby.
       */
      await lockWalletRow(tx, "recurringTransaction", walletId, id);

      const existing = await tx.recurringTransaction.findFirst({
        where: { id, walletId },

        select: {
          id: true,

          status: true,

          anchorDate: true,

          nextDate: true,

          frequency: true,

          endsAt: true,

          category: { select: { archivedAt: true } },
        },
      });

      if (!existing) {
        throw new ActionError("Pravidelná transakce nebyla nalezena.");
      }

      if (existing.category.archivedAt) {
        throw new ActionError(
          "Pravidelnou transakci nelze obnovit, protože její kategorie je archivovaná. Nejdřív kategorii obnov, nebo plánu vyber jinou aktivní kategorii.",
        );
      }

      /*
       * Opakované obnovení aktivního plánu
       * je idempotentní.
       */
      if (existing.status === RecurringTransactionStatus.ACTIVE) {
        return { deleted: false, skippedCount: 0 };
      }

      /*
       * Prisma schéma ukládá frekvenci jako String.
       * Před použitím v doménovém výpočtu ověříme,
       * že obsahuje podporovanou hodnotu.
       */
      const frequency = parseRecurrenceFrequency(existing.frequency);

      const schedule = getDueOccurrenceSchedule({
        anchorDate: existing.anchorDate,

        nextDate: existing.nextDate,

        frequency,

        throughDate: targetDate,

        endsAt: existing.endsAt,
      });

      /*
       * Plánu skončilo datum ukončení během pauzy (dnes): žádný
       * další termín nezbývá, takže se smaže jako po posledním
       * termínu. Podmínka na stav a nextDate chrání před souběžnou
       * změnou stejně jako u obnovení níže.
       */
      if (schedule.hasEnded) {
        const deleteResult = await tx.recurringTransaction.deleteMany({
          where: {
            id: existing.id,
            walletId,
            status: RecurringTransactionStatus.PAUSED,
            nextDate: existing.nextDate,
          },
        });

        if (deleteResult.count !== 1) {
          throw new ActionError("Pravidelná transakce byla souběžně změněna.");
        }

        return { deleted: true, skippedCount: 0 };
      }

      /*
       * Během pauzy nevznikají finanční
       * transakce. Termíny pouze uložíme
       * jako záměrně přeskočené.
       */
      const skippedResult =
        schedule.dueDates.length > 0
          ? await tx.recurringTransactionOccurrence.createMany({
              data: schedule.dueDates.map((scheduledDate) => ({
                recurringTransactionId: existing.id,

                scheduledDate,

                status: RecurringOccurrenceStatus.SKIPPED,
              })),

              /*
               * Unikátní klíč:
               *
               * recurringTransactionId
               * + scheduledDate
               *
               * chrání před duplicitou při
               * souběžném obnovení.
               */
              skipDuplicates: true,
            })
          : { count: 0 };

      /*
       * Podmínka na původní status a nextDate
       * zabraňuje přepsání změny, kterou mezitím
       * provedl jiný požadavek.
       */
      const updateResult = await tx.recurringTransaction.updateMany({
        where: {
          id: existing.id,

          walletId,

          status: RecurringTransactionStatus.PAUSED,

          nextDate: existing.nextDate,
        },

        data: {
          nextDate: schedule.nextDate,

          status: RecurringTransactionStatus.ACTIVE,
        },
      });

      if (updateResult.count !== 1) {
        throw new ActionError("Pravidelná transakce byla souběžně změněna.");
      }

      return { deleted: false, skippedCount: skippedResult.count };
    });

    revalidateRecurringViews(walletId);

    return result;
  });
}

export async function deleteRecurringTransaction(walletId: string, id: string) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    /*
     * Odstraněním platba končí (rozhodnuto 30. 11. 2026). Vytvořené
     * transakce zůstanou – smaže se jen plán a záznamy jeho termínů,
     * protože vazba vede od termínu k transakci.
     */
    const { count } = await prisma.recurringTransaction.deleteMany({
      where: { id, walletId },
    });

    if (count === 0) {
      throw new ActionError("Pravidelná transakce nebyla nalezena.");
    }

    revalidateRecurringViews(walletId);
  });
}
