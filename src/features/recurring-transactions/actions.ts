"use server";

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

import type {
  RecurrenceFrequency,
  RecurringTransactionType,
  RescheduleRecurringTransactionInput,
  SaveRecurringTransactionInput,
  UpdateRecurringTransactionInput,
} from "./types";

import { getDueOccurrenceSchedule } from "./recurrence";

const MAX_TRANSACTION_ATTEMPTS = 3;

function isPrismaWriteConflict(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return false;
  }

  return (
    (
      error as {
        code?: unknown;
      }
    ).code === "P2034"
  );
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

  /**
   * undefined znamená, že vstup hodnotu
   * vůbec neposlal.
   */
  endsAt: Date | null | undefined;
}

interface ValidatedEditableRecurringInput {
  name: string;
  amount: number;
  type: RecurringTransactionType;
  categoryId: string;

  endsAt: Date | null | undefined;
}

function normalizeName(name: string): string {
  const normalized = name.trim();

  if (!normalized) {
    throw new Error("Název pravidelné platby je povinný.");
  }

  return normalized;
}

function validateAmount(amount: number): void {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Částka musí být kladné číslo.");
  }
}

function validateType(type: RecurringTransactionType): void {
  if (type !== "income" && type !== "expense") {
    throw new Error("Neplatný typ pravidelné transakce.");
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
    throw new Error("Neplatná frekvence pravidelné transakce.");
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
    throw new Error(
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

    select: {
      id: true,
    },
  });

  if (!category) {
    throw new Error(
      "Vybraná kategorie neexistuje, je archivovaná nebo neodpovídá typu transakce.",
    );
  }
}

function validateEditableInput(
  data: UpdateRecurringTransactionInput,
): ValidatedEditableRecurringInput {
  const name = normalizeName(data.name);

  validateAmount(data.amount);

  validateType(data.type);

  const endsAt = parseOptionalEndDate(data.endsAt);

  return {
    name,

    amount: data.amount,

    type: data.type,

    categoryId: data.categoryId,

    endsAt,
  };
}

function validateInput(
  data: SaveRecurringTransactionInput,
): ValidatedRecurringInput {
  const editable = validateEditableInput(data);

  validateFrequency(data.frequency);

  const nextDate = dateOnlyToUtcDate(data.nextDate);

  return {
    ...editable,

    frequency: data.frequency,

    nextDate,
  };
}

function revalidateRecurringViews(walletId: string): void {
  revalidatePath(`/${walletId}/pravidelne`);
}

export async function createRecurringTransaction(
  walletId: string,
  data: SaveRecurringTransactionInput,
) {
  await requireWalletAccess(walletId);

  const validated = validateInput(data);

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
}

export async function updateRecurringTransaction(
  walletId: string,
  id: string,
  data: UpdateRecurringTransactionInput,
) {
  await requireWalletAccess(walletId);

  const validated = validateEditableInput(data);

  const recurringTransaction = await runSerializableWithRetry(async (tx) => {
    const existing = await tx.recurringTransaction.findFirst({
      where: {
        id,
        walletId,
      },

      select: {
        id: true,

        status: true,

        anchorDate: true,

        nextDate: true,

        endsAt: true,
      },
    });

    if (!existing) {
      throw new Error("Pravidelná transakce nebyla nalezena.");
    }

    if (existing.status === RecurringTransactionStatus.ENDED) {
      throw new Error("Ukončenou pravidelnou transakci nelze upravit.");
    }

    await requireValidCategory(
      tx,
      walletId,
      validated.categoryId,
      validated.type,
    );

    /*
     * undefined zachová současné endsAt.
     * null ho explicitně odstraní.
     */
    const nextEndsAt =
      validated.endsAt === undefined ? existing.endsAt : validated.endsAt;

    assertEndDateNotBefore(nextEndsAt, existing.anchorDate);

    const hasNoRemainingOccurrence =
      nextEndsAt !== null && nextEndsAt.getTime() < existing.nextDate.getTime();

    return tx.recurringTransaction.update({
      where: {
        id: existing.id,
      },

      data: {
        name: validated.name,

        amount: validated.amount,

        type: validated.type,

        categoryId: validated.categoryId,

        ...(validated.endsAt !== undefined
          ? {
              endsAt: validated.endsAt,
            }
          : {}),

        ...(hasNoRemainingOccurrence
          ? {
              status: RecurringTransactionStatus.ENDED,
            }
          : {}),
      },
    });
  });

  revalidateRecurringViews(walletId);

  return recurringTransaction;
}

export async function pauseRecurringTransaction(walletId: string, id: string) {
  await requireWalletAccess(walletId);

  const existing = await prisma.recurringTransaction.findFirst({
    where: {
      id,
      walletId,
    },
  });

  if (!existing) {
    throw new Error("Pravidelná transakce nebyla nalezena.");
  }

  if (existing.status === RecurringTransactionStatus.ENDED) {
    throw new Error("Ukončenou pravidelnou transakci nelze pozastavit.");
  }

  /*
   * Akce je idempotentní.
   */
  if (existing.status === RecurringTransactionStatus.PAUSED) {
    return existing;
  }

  const recurringTransaction = await prisma.recurringTransaction.update({
    where: {
      id: existing.id,
    },

    data: {
      status: RecurringTransactionStatus.PAUSED,
    },
  });

  revalidateRecurringViews(walletId);

  return recurringTransaction;
}

export async function resumeRecurringTransaction(walletId: string, id: string) {
  await requireWalletAccess(walletId);

  /*
   * Termíny splatné právě dnes se při obnovení
   * rovněž považují za součást uplynulé pauzy.
   */
  const targetDateOnly = dateToDateOnlyInTimeZone(
    new Date(),
    HISTORY_TIME_ZONE,
  );

  const targetDate = dateOnlyToUtcDate(targetDateOnly);

  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt += 1) {
    try {
      const result = await prisma.$transaction(
        async (tx) => {
          const existing = await tx.recurringTransaction.findFirst({
            where: {
              id,
              walletId,
            },

            select: {
              id: true,

              status: true,

              anchorDate: true,

              nextDate: true,

              frequency: true,

              endsAt: true,

              category: {
                select: {
                  archivedAt: true,
                },
              },
            },
          });

          if (!existing) {
            throw new Error("Pravidelná transakce nebyla nalezena.");
          }

          if (existing.category.archivedAt) {
            throw new Error(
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
            throw new Error("Ukončenou pravidelnou transakci nelze obnovit.");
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
              : {
                  count: 0,
                };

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
            throw new Error("Pravidelná transakce byla souběžně změněna.");
          }

          return {
            status: nextStatus,

            skippedCount: skippedResult.count,
          };
        },
        {
          isolationLevel: "Serializable",
        },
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
  throw lastError ?? new Error("Pravidelnou transakci se nepodařilo obnovit.");
}

export async function rescheduleRecurringTransaction(
  walletId: string,
  id: string,
  data: RescheduleRecurringTransactionInput,
) {
  await requireWalletAccess(walletId);

  validateFrequency(data.frequency);

  const nextDate = dateOnlyToUtcDate(data.nextDate);

  const today = dateOnlyToUtcDate(
    dateToDateOnlyInTimeZone(new Date(), HISTORY_TIME_ZONE),
  );

  /*
   * Minulé datum by catch-up okamžitě
   * interpretoval jako chybějící výskyt.
   */
  if (nextDate.getTime() < today.getTime()) {
    throw new Error("Nový harmonogram nemůže začínat v minulosti.");
  }

  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt += 1) {
    try {
      const result = await prisma.$transaction(
        async (tx) => {
          const existing = await tx.recurringTransaction.findFirst({
            where: {
              id,
              walletId,
            },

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
            throw new Error("Pravidelná transakce nebyla nalezena.");
          }

          if (existing.status === RecurringTransactionStatus.ENDED) {
            throw new Error(
              "Ukončenou pravidelnou transakci nelze přeplánovat.",
            );
          }

          /*
           * Historické occurrences zůstávají
           * zdrojem pravdy pro staré termíny.
           */
          const latestOccurrence =
            await tx.recurringTransactionOccurrence.findFirst({
              where: {
                recurringTransactionId: existing.id,
              },

              orderBy: {
                scheduledDate: "desc",
              },

              select: {
                scheduledDate: true,
              },
            });

          if (
            latestOccurrence &&
            nextDate.getTime() <= latestOccurrence.scheduledDate.getTime()
          ) {
            throw new Error(
              "Nový první výskyt musí následovat až po posledním zpracovaném termínu.",
            );
          }

          if (
            existing.endsAt &&
            nextDate.getTime() > existing.endsAt.getTime()
          ) {
            throw new Error(
              "Nový první výskyt nemůže být později než datum ukončení plánu.",
            );
          }

          /*
           * Podmínky na původní hodnoty chrání
           * před souběžným přeplánováním.
           */
          const updateResult = await tx.recurringTransaction.updateMany({
            where: {
              id: existing.id,

              walletId,

              status: existing.status,

              frequency: existing.frequency,

              nextDate: existing.nextDate,
            },

            data: {
              /*
               * Nový první budoucí výskyt
               * se stává novou kotvou.
               */
              anchorDate: nextDate,

              nextDate,

              frequency: data.frequency,
            },
          });

          if (updateResult.count !== 1) {
            throw new Error("Pravidelná transakce byla mezitím změněna.");
          }

          return {
            id: existing.id,

            status: existing.status,

            frequency: data.frequency,

            anchorDate: nextDate,

            nextDate,
          };
        },
        {
          isolationLevel: "Serializable",
        },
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

  throw (
    lastError ?? new Error("Pravidelnou transakci se nepodařilo přeplánovat.")
  );
}

export async function endRecurringTransaction(walletId: string, id: string) {
  await requireWalletAccess(walletId);

  const existing = await prisma.recurringTransaction.findFirst({
    where: {
      id,
      walletId,
    },
  });

  if (!existing) {
    throw new Error("Pravidelná transakce nebyla nalezena.");
  }

  /*
   * Opakované ukončení není chyba.
   */
  if (existing.status === RecurringTransactionStatus.ENDED) {
    return existing;
  }

  const recurringTransaction = await prisma.recurringTransaction.update({
    where: {
      id: existing.id,
    },

    data: {
      status: RecurringTransactionStatus.ENDED,
    },
  });

  revalidateRecurringViews(walletId);

  return recurringTransaction;
}

export async function deleteRecurringTransaction(walletId: string, id: string) {
  await requireWalletAccess(walletId);

  /*
   * Historický plán nesmíme fyzicky smazat.
   *
   * Smazáním occurrences bychom ztratili
   * původ vygenerovaných transakcí i
   * idempotentní klíče zpracovaných termínů.
   */
  await prisma.$transaction(
    async (tx) => {
      const existing = await tx.recurringTransaction.findFirst({
        where: {
          id,
          walletId,
        },

        select: {
          id: true,

          _count: {
            select: {
              occurrences: true,
            },
          },
        },
      });

      if (!existing) {
        throw new Error("Pravidelná transakce nebyla nalezena.");
      }

      if (existing._count.occurrences > 0) {
        throw new Error(
          "Pravidelnou transakci s historií nelze smazat. Místo toho ji ukončete.",
        );
      }

      await tx.recurringTransaction.delete({
        where: {
          id: existing.id,
        },
      });
    },
    {
      isolationLevel: "Serializable",
    },
  );

  revalidateRecurringViews(walletId);
}
