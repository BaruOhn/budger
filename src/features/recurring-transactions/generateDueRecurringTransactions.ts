import {
  Prisma,
  RecurringGenerationRunStatus,
  RecurringGenerationScope,
  RecurringGenerationTrigger,
  RecurringOccurrenceStatus,
  RecurringTransactionStatus,
} from "@prisma/client";

import { prisma } from "@/lib/prisma";

import {
  dateOnlyToUtcDate,
  dateToDateOnlyInTimeZone,
  utcDateToDateOnly,
  type DateOnlyString,
} from "@/lib/dateOnly";

import {
  HISTORY_TIME_ZONE,
} from "@/lib/history/period";

import {
  getNextOccurrenceDate,
} from "./recurrence";

import type {
  RecurrenceFrequency,
  RecurringTransactionType,
} from "./types";

const MAX_TRANSACTION_RETRIES =
  5;

const DEFAULT_MAX_OCCURRENCES_PER_PLAN =
  10_000;

const MAX_RUN_ERROR_LENGTH =
  10_000;

interface GenerateDueRecurringTransactionsInput {
  trigger: RecurringGenerationTrigger;

  /**
   * LOGIN běh musí obsahovat konkrétního
   * uživatele. Bez userId jde o globální běh.
   */
  userId?: string;

  /**
   * Poslední kalendářní den, který má být
   * zahrnutý. Výchozí je dnešek v Praze.
   */
  targetDate?: DateOnlyString;

  /**
   * Ochrana před poškozeným nebo extrémně
   * starým denním plánem.
   */
  maxOccurrencesPerPlan?: number;
}

export interface GenerateDueRecurringTransactionsResult {
  runId: string;
  status: RecurringGenerationRunStatus;

  targetDate: DateOnlyString;
  previousDayCovered: boolean;

  generatedCount: number;
  skippedCount: number;
  failedCount: number;
  remainingDueCount: number;
}

type ProcessOccurrenceResult =
  | {
      kind: "generated";
      transactionId: string;
    }
  | {
      kind: "already-processed";
    }
  | {
      kind:
        | "not-due"
        | "inactive"
        | "ended"
        | "missing";
    };

interface ProcessPlanResult {
  generatedCount: number;
  skippedCount: number;
}

function normalizeUtcDateOnly(
  value: Date,
): Date {
  return dateOnlyToUtcDate(
    utcDateToDateOnly(
      value,
    ),
  );
}

function addUtcDays(
  value: Date,
  days: number,
): Date {
  return new Date(
    Date.UTC(
      value.getUTCFullYear(),
      value.getUTCMonth(),
      value.getUTCDate() +
        days,
    ),
  );
}

function parseType(
  value: string,
): RecurringTransactionType {
  if (
    value === "income" ||
    value === "expense"
  ) {
    return value;
  }

  throw new Error(
    `Neplatný typ pravidelné transakce: ${value}`,
  );
}

function parseFrequency(
  value: string,
): RecurrenceFrequency {
  if (
    value === "daily" ||
    value === "weekly" ||
    value === "monthly" ||
    value === "yearly"
  ) {
    return value;
  }

  throw new Error(
    `Neplatná frekvence pravidelné transakce: ${value}`,
  );
}

function getErrorMessage(
  error: unknown,
): string {
  if (
    error instanceof Error
  ) {
    return error.message;
  }

  return String(error);
}

function isRetryableTransactionError(
  error: unknown,
): boolean {
  if (
    typeof error !==
      "object" ||
    error === null ||
    !("code" in error)
  ) {
    return false;
  }

  return (
    (error as {
      code?: unknown;
    }).code === "P2034"
  );
}

/**
 * Spustí krátkou serializovatelnou
 * databázovou transakci.
 *
 * Při souběhu scheduleru a login triggeru
 * může PostgreSQL jednu transakci odmítnout.
 * V takovém případě ji zopakujeme.
 */
async function runSerializableTransaction<T>(
  operation: (
    tx: Prisma.TransactionClient,
  ) => Promise<T>,
): Promise<T> {
  for (
    let attempt = 1;
    attempt <=
    MAX_TRANSACTION_RETRIES;
    attempt += 1
  ) {
    try {
      return await prisma.$transaction(
        operation,
        {
          isolationLevel:
            Prisma
              .TransactionIsolationLevel
              .Serializable,

          maxWait: 5_000,
          timeout: 10_000,
        },
      );
    } catch (error) {
      const canRetry =
        isRetryableTransactionError(
          error,
        ) &&
        attempt <
          MAX_TRANSACTION_RETRIES;

      if (!canRetry) {
        throw error;
      }
    }
  }

  throw new Error(
    "Generování transakce překročilo maximální počet opakování.",
  );
}

/**
 * Filtr plánů podle rozsahu běhu.
 *
 * Bez userId se zpracovávají všechny
 * peněženky. S userId pouze peněženky
 * konkrétního uživatele.
 */
function createPlanScopeWhere(
  userId: string | undefined,
): Prisma.RecurringTransactionWhereInput {
  return {
    status:
      RecurringTransactionStatus.ACTIVE,

    ...(userId
      ? {
          wallet: {
            userId,
          },
        }
      : {}),
  };
}

/**
 * Zpracuje právě jeden nejbližší splatný
 * výskyt konkrétního plánu.
 *
 * Záměrně nezpracovává celý catch-up najednou,
 * aby databázová transakce zůstala krátká.
 */
async function processNextDueOccurrence(
  recurringTransactionId: string,
  targetDate: Date,
): Promise<ProcessOccurrenceResult> {
  return runSerializableTransaction(
    async (tx) => {
      const plan =
        await tx.recurringTransaction.findUnique({
          where: {
            id:
              recurringTransactionId,
          },

          select: {
            id: true,
            name: true,
            amount: true,
            type: true,
            frequency: true,

            anchorDate: true,
            nextDate: true,
            endsAt: true,
            status: true,

            walletId: true,
            categoryId: true,

            category: {
              select: {
                walletId: true,
                type: true,
              },
            },
          },
        });

      if (!plan) {
        return {
          kind: "missing",
        };
      }

      if (
        plan.status !==
        RecurringTransactionStatus.ACTIVE
      ) {
        return {
          kind: "inactive",
        };
      }

      const anchorDate =
        normalizeUtcDateOnly(
          plan.anchorDate,
        );

      const scheduledDate =
        normalizeUtcDateOnly(
          plan.nextDate,
        );

      const normalizedTargetDate =
        normalizeUtcDateOnly(
          targetDate,
        );

      const endsAt =
        plan.endsAt
          ? normalizeUtcDateOnly(
              plan.endsAt,
            )
          : null;

      if (
        scheduledDate.getTime() >
        normalizedTargetDate.getTime()
      ) {
        return {
          kind: "not-due",
        };
      }

      /*
       * Plán může mít nextDate už za hranicí
       * endsAt například po předchozí editaci.
       */
      if (
        endsAt &&
        scheduledDate.getTime() >
          endsAt.getTime()
      ) {
        await tx.recurringTransaction.updateMany({
          where: {
            id:
              plan.id,

            status:
              RecurringTransactionStatus.ACTIVE,

            nextDate:
              plan.nextDate,
          },

          data: {
            status:
              RecurringTransactionStatus.ENDED,
          },
        });

        return {
          kind: "ended",
        };
      }

      if (
        !Number.isFinite(
          plan.amount,
        ) ||
        plan.amount <= 0
      ) {
        throw new Error(
          `Plán "${plan.name}" má neplatnou částku.`,
        );
      }

      const type =
        parseType(
          plan.type,
        );

      const frequency =
        parseFrequency(
          plan.frequency,
        );

      /*
       * Relace zajišťuje existenci kategorie,
       * ale ověřujeme také peněženku a typ.
       */
      if (
        plan.category.walletId !==
          plan.walletId ||
        plan.category.type !==
          type
      ) {
        throw new Error(
          `Kategorie plánu "${plan.name}" neodpovídá jeho peněžence nebo typu.`,
        );
      }

      const followingDate =
        getNextOccurrenceDate({
          anchorDate,
          currentDate:
            scheduledDate,
          frequency,
        });

      const shouldEndAfterOccurrence =
        endsAt !== null &&
        followingDate.getTime() >
          endsAt.getTime();

      const followingStatus =
        shouldEndAfterOccurrence
          ? RecurringTransactionStatus.ENDED
          : RecurringTransactionStatus.ACTIVE;

      /*
       * Unikátní kombinace plánu a data
       * je idempotency klíč.
       *
       * count = 1:
       * tento běh výskyt právě vytvořil
       *
       * count = 0:
       * výskyt už vytvořil jiný nebo
       * předchozí běh
       */
      const occurrenceInsert =
        await tx
          .recurringTransactionOccurrence
          .createMany({
            data: {
              recurringTransactionId:
                plan.id,

              scheduledDate,

              status:
                RecurringOccurrenceStatus.GENERATED,
            },

            skipDuplicates: true,
          });

      if (
        occurrenceInsert.count ===
        0
      ) {
        /*
         * Výskyt už existuje. Skutečnou
         * transakci nevytváříme znovu.
         *
         * Podmínka na původní nextDate brání
         * vrácení plánu zpět při souběžném běhu.
         */
        await tx.recurringTransaction.updateMany({
          where: {
            id:
              plan.id,

            status:
              RecurringTransactionStatus.ACTIVE,

            nextDate:
              plan.nextDate,
          },

          data: {
            nextDate:
              followingDate,

            status:
              followingStatus,
          },
        });

        return {
          kind:
            "already-processed",
        };
      }

      /*
       * Teprve vlastník nového occurrence
       * vytvoří skutečný historický záznam.
       */
      const transaction =
        await tx.transaction.create({
          data: {
            walletId:
              plan.walletId,

            categoryId:
              plan.categoryId,

            amount:
              plan.amount,

            type,

            date:
              scheduledDate,

            note:
              plan.name,
          },
        });

      await tx
        .recurringTransactionOccurrence
        .update({
          where: {
            recurringTransactionId_scheduledDate:
              {
                recurringTransactionId:
                  plan.id,

                scheduledDate,
              },
          },

          data: {
            transactionId:
              transaction.id,

            status:
              RecurringOccurrenceStatus.GENERATED,
          },
        });

      /*
       * nextDate používáme jako jednoduchý
       * concurrency token. Pokud už se změnil,
       * celá transakce se vrátí zpět.
       */
      const advanceResult =
        await tx.recurringTransaction.updateMany({
          where: {
            id:
              plan.id,

            status:
              RecurringTransactionStatus.ACTIVE,

            nextDate:
              plan.nextDate,
          },

          data: {
            nextDate:
              followingDate,

            status:
              followingStatus,
          },
        });

      if (
        advanceResult.count !==
        1
      ) {
        throw new Error(
          `Plán "${plan.name}" byl během generování souběžně změněn.`,
        );
      }

      return {
        kind: "generated",
        transactionId:
          transaction.id,
      };
    },
  );
}

/**
 * Zpracuje všechny zmeškané výskyty
 * jednoho plánu až do cílového dne.
 */
async function processPlanThroughDate(
  recurringTransactionId: string,
  targetDate: Date,
  maxOccurrences: number,
): Promise<ProcessPlanResult> {
  let generatedCount = 0;
  let skippedCount = 0;

  for (
    let index = 0;
    index < maxOccurrences;
    index += 1
  ) {
    const result =
      await processNextDueOccurrence(
        recurringTransactionId,
        targetDate,
      );

    if (
      result.kind ===
      "generated"
    ) {
      generatedCount += 1;
      continue;
    }

    if (
      result.kind ===
      "already-processed"
    ) {
      skippedCount += 1;
      continue;
    }

    return {
      generatedCount,
      skippedCount,
    };
  }

  throw new Error(
    `Plán ${recurringTransactionId} překročil maximální počet ${maxOccurrences} výskytů v jednom běhu.`,
  );
}

function validateRunInput({
  trigger,
  userId,
  maxOccurrencesPerPlan,
}: {
  trigger:
    RecurringGenerationTrigger;
  userId?: string;
  maxOccurrencesPerPlan: number;
}): void {
  if (
    trigger ===
      RecurringGenerationTrigger.LOGIN &&
    !userId
  ) {
    throw new Error(
      "Login generování vyžaduje ID uživatele.",
    );
  }

  if (
    trigger ===
      RecurringGenerationTrigger.SCHEDULED &&
    userId
  ) {
    throw new Error(
      "Plánované generování musí být globální.",
    );
  }

  if (
    !Number.isInteger(
      maxOccurrencesPerPlan,
    ) ||
    maxOccurrencesPerPlan <= 0
  ) {
    throw new Error(
      "Maximální počet výskytů musí být kladné celé číslo.",
    );
  }
}

/**
 * Hlavní vstupní bod pro cron, login catch-up
 * i budoucí ruční spuštění.
 */
export async function generateDueRecurringTransactions({
  trigger,
  userId,
  targetDate,
  maxOccurrencesPerPlan =
    DEFAULT_MAX_OCCURRENCES_PER_PLAN,
}: GenerateDueRecurringTransactionsInput): Promise<GenerateDueRecurringTransactionsResult> {
  validateRunInput({
    trigger,
    userId,
    maxOccurrencesPerPlan,
  });

  const targetDateOnly =
    targetDate ??
    dateToDateOnlyInTimeZone(
      new Date(),
      HISTORY_TIME_ZONE,
    );

  const normalizedTargetDate =
    dateOnlyToUtcDate(
      targetDateOnly,
    );

  const scope =
    userId
      ? RecurringGenerationScope.USER
      : RecurringGenerationScope.GLOBAL;

  const planScopeWhere =
    createPlanScopeWhere(
      userId,
    );

  /*
   * Globální úspěšný běh pokrývá i jednotlivé
   * uživatele. Uživatelský běh naopak
   * nepokrývá ostatní uživatele.
   */
  const coverageScopeWhere:
    Prisma.RecurringGenerationRunWhereInput =
    userId
      ? {
          OR: [
            {
              scope:
                RecurringGenerationScope.GLOBAL,
            },
            {
              scope:
                RecurringGenerationScope.USER,

              userId,
            },
          ],
        }
      : {
          scope:
            RecurringGenerationScope.GLOBAL,
        };

  const previousDay =
    addUtcDays(
      normalizedTargetDate,
      -1,
    );

  const [
    latestSuccessfulCoverage,
    earliestDuePlan,
  ] = await Promise.all([
    prisma.recurringGenerationRun.findFirst({
      where: {
        status:
          RecurringGenerationRunStatus.SUCCESS,

        processedThrough: {
          not: null,
        },

        ...coverageScopeWhere,
      },

      orderBy: {
        processedThrough:
          "desc",
      },

      select: {
        processedThrough:
          true,
      },
    }),

    prisma.recurringTransaction.findFirst({
      where: {
        ...planScopeWhere,

        nextDate: {
          lte:
            normalizedTargetDate,
        },
      },

      orderBy: {
        nextDate: "asc",
      },

      select: {
        nextDate: true,
      },
    }),
  ]);

  const previousDayCovered =
    latestSuccessfulCoverage
      ?.processedThrough
      ? latestSuccessfulCoverage
          .processedThrough
          .getTime() >=
        previousDay.getTime()
      : false;

  const run =
    await prisma.recurringGenerationRun.create({
      data: {
        trigger,
        scope,

        status:
          RecurringGenerationRunStatus.RUNNING,

        targetDate:
          normalizedTargetDate,

        previousDayCovered,

        catchUpFrom:
          previousDayCovered
            ? null
            : earliestDuePlan
                ?.nextDate ??
              null,

        userId:
          userId ?? null,
      },
    });

  let generatedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  const errors: string[] =
    [];

  try {
    const plans =
      await prisma.recurringTransaction.findMany({
        where: {
          ...planScopeWhere,

          nextDate: {
            lte:
              normalizedTargetDate,
          },
        },

        orderBy: [
          {
            nextDate:
              "asc",
          },
          {
            id:
              "asc",
          },
        ],

        select: {
          id: true,
        },
      });

    /*
     * Zpracování je záměrně sekvenční.
     * Jednotlivé výskyty mají vlastní krátké
     * databázové transakce.
     */
    for (
      const plan of plans
    ) {
      try {
        const result =
          await processPlanThroughDate(
            plan.id,
            normalizedTargetDate,
            maxOccurrencesPerPlan,
          );

        generatedCount +=
          result.generatedCount;

        skippedCount +=
          result.skippedCount;
      } catch (error) {
        failedCount += 1;

        errors.push(
          `[${plan.id}] ${getErrorMessage(
            error,
          )}`,
        );
      }
    }

    /*
     * Kontrola zachytí také plán vytvořený
     * souběžně během právě probíhajícího běhu.
     */
    const remainingDueCount =
      await prisma.recurringTransaction.count({
        where: {
          ...planScopeWhere,

          nextDate: {
            lte:
              normalizedTargetDate,
          },
        },
      });

    let status:
      RecurringGenerationRunStatus;

    if (
      failedCount === 0 &&
      remainingDueCount === 0
    ) {
      status =
        RecurringGenerationRunStatus.SUCCESS;
    } else if (
      generatedCount > 0 ||
      skippedCount > 0
    ) {
      status =
        RecurringGenerationRunStatus.PARTIAL;
    } else {
      status =
        RecurringGenerationRunStatus.FAILED;
    }

    if (
      remainingDueCount > 0
    ) {
      errors.push(
        `Po dokončení běhu zůstává ${remainingDueCount} splatných plánů.`,
      );
    }

    const errorMessage =
      errors.length > 0
        ? errors
            .join("\n")
            .slice(
              0,
              MAX_RUN_ERROR_LENGTH,
            )
        : null;

    await prisma.recurringGenerationRun.update({
      where: {
        id:
          run.id,
      },

      data: {
        status,

        processedThrough:
          status ===
          RecurringGenerationRunStatus.SUCCESS
            ? normalizedTargetDate
            : null,

        generatedCount,
        skippedCount,
        failedCount,

        errorMessage,

        finishedAt:
          new Date(),
      },
    });

    return {
      runId:
        run.id,

      status,

      targetDate:
        targetDateOnly,

      previousDayCovered,

      generatedCount,
      skippedCount,
      failedCount,
      remainingDueCount,
    };
  } catch (error) {
    const errorMessage =
      getErrorMessage(
        error,
      ).slice(
        0,
        MAX_RUN_ERROR_LENGTH,
      );

    /*
     * Pokusíme se uložit selhání běhu,
     * ale případná chyba auditu nesmí zakrýt
     * původní chybu generování.
     */
    try {
      await prisma.recurringGenerationRun.update({
        where: {
          id:
            run.id,
        },

        data: {
          status:
            RecurringGenerationRunStatus.FAILED,

          generatedCount,
          skippedCount,

          failedCount:
            Math.max(
              failedCount,
              1,
            ),

          errorMessage,

          finishedAt:
            new Date(),
        },
      });
    } catch (
      auditError
    ) {
      console.error(
        "Nepodařilo se uložit selhání generovacího běhu:",
        auditError,
      );
    }

    throw error;
  }
}