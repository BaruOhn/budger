"use server";

import { ActionError, runAction } from "@/lib/action-result";
import { isMoneyAmount } from "@/lib/amount";

import {
  RecurringOccurrenceStatus,
  RecurringTransactionStatus,
  type Prisma,
} from "@prisma/client";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";

import { requireWalletAccess } from "@/lib/auth-utils";

import { dateOnlyToUtcDate, dateToDateOnlyInTimeZone } from "@/lib/dateOnly";

import { HISTORY_TIME_ZONE } from "@/lib/history/period";

import { MAX_RECURRING_TRANSACTION_NAME_LENGTH } from "./constants";

import type {
  RecurrenceFrequency,
  RecurringTransactionType,
  SaveRecurringTransactionInput,
  UpdateRecurringTransactionInput,
} from "./types";

import { getDueOccurrenceSchedule } from "./recurrence";

const MAX_TRANSACTION_ATTEMPTS = 3;

function isPrismaWriteConflict(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return false;
  }

  return (error as { code?: unknown }).code === "P2034";
}

async function runSerializableWithRetry<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt += 1) {
    try {
      return await prisma.$transaction(operation, {
        isolationLevel: "Serializable",
      });
    } catch (error) {
      lastError = error;

      if (
        !isPrismaWriteConflict(error) ||
        attempt === MAX_TRANSACTION_ATTEMPTS
      ) {
        throw error;
      }
    }
  }

  throw lastError ?? new Error("Databázovou změnu se nepodařilo dokončit.");
}

interface ValidatedRecurringInput {
  name: string;
  amount: number;
  type: RecurringTransactionType;
  frequency: RecurrenceFrequency;
  categoryId: string;
  nextDate: Date;
  endsAt: Date | null | undefined;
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

function validateType(type: RecurringTransactionType): void {
  if (type !== "income" && type !== "expense") {
    throw new ActionError("Neplatný typ pravidelné transakce.");
  }
}

function validateFrequency(
  frequency: string,
): asserts frequency is RecurrenceFrequency {
  if (
    frequency !== "daily" &&
    frequency !== "weekly" &&
    frequency !== "monthly" &&
    frequency !== "yearly"
  ) {
    throw new ActionError("Neplatná frekvence pravidelné transakce.");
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

async function requireValidCategory(
  tx: Prisma.TransactionClient,
  walletId: string,
  categoryId: string,
  type: RecurringTransactionType,
): Promise<void> {
  const category = await tx.category.findFirst({
    where: {
      id: categoryId,

      walletId,

      type,

      archivedAt: null,
    },

    select: { id: true },
  });

  if (!category) {
    throw new ActionError(
      "Vybraná kategorie neexistuje, je archivovaná nebo neodpovídá typu transakce.",
    );
  }
}

function validateInput(
  data: SaveRecurringTransactionInput | UpdateRecurringTransactionInput,
): ValidatedRecurringInput {
  const name = normalizeName(data.name);

  validateAmount(data.amount);
  validateType(data.type);
  validateFrequency(data.frequency);

  return {
    name,
    amount: data.amount,
    type: data.type,
    frequency: data.frequency,
    categoryId: data.categoryId,
    nextDate: dateOnlyToUtcDate(data.nextDate),
    endsAt: parseOptionalEndDate(data.endsAt),
  };
}

function revalidateRecurringViews(walletId: string): void {
  revalidatePath(`/${walletId}/pravidelne`);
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

    const recurringTransaction = await runSerializableWithRetry(async (tx) => {
      await requireValidCategory(
        tx,
        walletId,
        validated.categoryId,
        validated.type,
      );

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
        },
      });
    });

    revalidateRecurringViews(walletId);

    return recurringTransaction;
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

    const recurringTransaction = await runSerializableWithRetry(async (tx) => {
      const existing = await tx.recurringTransaction.findFirst({
        where: { id, walletId },

        select: {
          id: true,
          status: true,
          frequency: true,
          anchorDate: true,
          nextDate: true,
          endsAt: true,
        },
      });

      if (!existing) {
        throw new ActionError("Pravidelná transakce nebyla nalezena.");
      }

      if (existing.status === RecurringTransactionStatus.ENDED) {
        throw new ActionError("Ukončenou pravidelnou transakci nelze upravit.");
      }

      validateFrequency(existing.frequency);

      await requireValidCategory(
        tx,
        walletId,
        validated.categoryId,
        validated.type,
      );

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

      const hasNoRemainingOccurrence =
        nextEndsAt !== null &&
        nextEndsAt.getTime() < effectiveNextDate.getTime();

      return tx.recurringTransaction.update({
        where: { id: existing.id },

        data: {
          name: validated.name,
          amount: validated.amount,
          type: validated.type,
          categoryId: validated.categoryId,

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

          ...(hasNoRemainingOccurrence
            ? { status: RecurringTransactionStatus.ENDED }
            : {}),
        },
      });
    });

    revalidateRecurringViews(walletId);

    return recurringTransaction;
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

    if (existing.status === RecurringTransactionStatus.ENDED) {
      throw new ActionError(
        "Ukončenou pravidelnou transakci nelze pozastavit.",
      );
    }

    /*
     * Akce je idempotentní.
     */
    if (existing.status === RecurringTransactionStatus.PAUSED) {
      return existing;
    }

    const recurringTransaction = await prisma.recurringTransaction.update({
      where: { id: existing.id },

      data: { status: RecurringTransactionStatus.PAUSED },
    });

    revalidateRecurringViews(walletId);

    return recurringTransaction;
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

    let lastError: unknown;

    for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt += 1) {
      try {
        const result = await prisma.$transaction(
          async (tx) => {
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
                "Pravidelnou transakci nelze obnovit, protože její kategorie je archivovaná. Nejprve kategorii obnovte nebo plánu vyberte jinou aktivní kategorii.",
              );
            }

            /*
             * Opakované obnovení aktivního plánu
             * je idempotentní.
             */
            if (existing.status === RecurringTransactionStatus.ACTIVE) {
              return {
                status: RecurringTransactionStatus.ACTIVE,

                skippedCount: 0,
              };
            }

            if (existing.status === RecurringTransactionStatus.ENDED) {
              throw new ActionError(
                "Ukončenou pravidelnou transakci nelze obnovit.",
              );
            }

            /*
             * Prisma schéma ukládá frekvenci jako String.
             * Před použitím v doménovém výpočtu ověříme,
             * že obsahuje podporovanou hodnotu.
             */
            validateFrequency(existing.frequency);

            const schedule = getDueOccurrenceSchedule({
              anchorDate: existing.anchorDate,

              nextDate: existing.nextDate,

              frequency: existing.frequency,

              throughDate: targetDate,

              endsAt: existing.endsAt,
            });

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

            const nextStatus = schedule.hasEnded
              ? RecurringTransactionStatus.ENDED
              : RecurringTransactionStatus.ACTIVE;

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

                status: nextStatus,
              },
            });

            if (updateResult.count !== 1) {
              throw new ActionError(
                "Pravidelná transakce byla souběžně změněna.",
              );
            }

            return {
              status: nextStatus,

              skippedCount: skippedResult.count,
            };
          },
          { isolationLevel: "Serializable" },
        );

        revalidateRecurringViews(walletId);

        return result;
      } catch (error) {
        lastError = error;

        if (
          !isPrismaWriteConflict(error) ||
          attempt === MAX_TRANSACTION_ATTEMPTS
        ) {
          throw error;
        }
      }
    }

    /*
     * Smyčka vždy buď vrátí výsledek,
     * nebo vyhodí poslední chybu.
     */
    throw (
      lastError ?? new Error("Pravidelnou transakci se nepodařilo obnovit.")
    );
  });
}

export async function endRecurringTransaction(walletId: string, id: string) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const existing = await prisma.recurringTransaction.findFirst({
      where: { id, walletId },
    });

    if (!existing) {
      throw new ActionError("Pravidelná transakce nebyla nalezena.");
    }

    /*
     * Opakované ukončení není chyba.
     */
    if (existing.status === RecurringTransactionStatus.ENDED) {
      return existing;
    }

    const recurringTransaction = await prisma.recurringTransaction.update({
      where: { id: existing.id },

      data: { status: RecurringTransactionStatus.ENDED },
    });

    revalidateRecurringViews(walletId);

    return recurringTransaction;
  });
}

export async function deleteRecurringTransaction(walletId: string, id: string) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    /*
     * Plán s historií lze smazat až po ukončení, aby uživatel
     * aktivní platbu nesmazal omylem. Vytvořené transakce zůstanou –
     * smaže se jen plán a jeho záznamy výskytů, protože vazba
     * vede od výskytu k transakci.
     *
     * Podmínka je přímo v dotazu, takže mezi kontrolou
     * a smazáním nemůže souběžně vzniknout nový výskyt.
     */
    const { count } = await prisma.recurringTransaction.deleteMany({
      where: {
        id,
        walletId,
        OR: [
          { status: RecurringTransactionStatus.ENDED },
          { occurrences: { none: {} } },
        ],
      },
    });

    if (count === 0) {
      const exists = await prisma.recurringTransaction.count({
        where: { id, walletId },
      });

      throw new ActionError(
        exists > 0
          ? "Pravidelnou platbu s historií nejprve ukončete."
          : "Pravidelná transakce nebyla nalezena.",
      );
    }

    revalidateRecurringViews(walletId);
  });
}
