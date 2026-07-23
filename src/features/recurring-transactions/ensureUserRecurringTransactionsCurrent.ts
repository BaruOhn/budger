import {
  RecurringGenerationRunStatus,
  RecurringGenerationScope,
  RecurringGenerationTrigger,
  RecurringTransactionStatus,
} from "@prisma/client";

import { prisma } from "@/lib/prisma";

import {
  dateOnlyToUtcDate,
  dateToDateOnlyInTimeZone,
  type DateOnlyString,
} from "@/lib/dateOnly";

import {
  HISTORY_TIME_ZONE,
} from "@/lib/history/period";

import {
  generateDueRecurringTransactions,
  type GenerateDueRecurringTransactionsResult,
} from "./generateDueRecurringTransactions";

export interface EnsureUserRecurringTransactionsResult {
  targetDate: DateOnlyString;

  /**
   * false znamená, že dnešek už byl pokrytý
   * a nezůstal žádný splatný plán.
   */
  didRun: boolean;

  generationResult:
    | GenerateDueRecurringTransactionsResult
    | null;
}

/**
 * Ochrana před několika souběžnými queries
 * stejného uživatele v jednom Node procesu.
 *
 * Databázová idempotence zůstává hlavní
 * ochranou mezi více kontejnery nebo instancemi.
 */
const inFlightEnsures =
  new Map<
    string,
    Promise<EnsureUserRecurringTransactionsResult>
  >();

async function ensureUserRecurringTransactionsCurrentInternal(
  userId: string,
  targetDate: DateOnlyString,
): Promise<EnsureUserRecurringTransactionsResult> {
  const targetDateUtc =
    dateOnlyToUtcDate(
      targetDate,
    );

  const [
    successfulCoverage,
    duePlan,
  ] = await Promise.all([
    /*
     * Globální úspěšný běh pokrývá všechny
     * uživatele. Uživatelský běh pokrývá
     * pouze konkrétního uživatele.
     */
    prisma.recurringGenerationRun.findFirst({
      where: {
        status:
          RecurringGenerationRunStatus.SUCCESS,

        finishedAt: {
          not: null,
        },

        processedThrough: {
          gte:
            targetDateUtc,
        },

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
      },

      orderBy: [
        {
          processedThrough:
            "desc",
        },
        {
          finishedAt:
            "desc",
        },
      ],

      select: {
        id: true,
      },
    }),

    /*
     * Tato kontrola zachytí:
     *
     * - nový plán vytvořený po dnešním cronu,
     * - plán, který při předchozím běhu selhal,
     * - několik dní zmeškaných výskytů.
     */
    prisma.recurringTransaction.findFirst({
      where: {
        status:
          RecurringTransactionStatus.ACTIVE,

        nextDate: {
          lte:
            targetDateUtc,
        },

        wallet: {
          userId,
        },
      },

      select: {
        id: true,
      },
    }),
  ]);

  /*
   * Dnešek je pokrytý a databáze neobsahuje
   * žádný dosud splatný plán uživatele.
   */
  if (
    successfulCoverage &&
    !duePlan
  ) {
    return {
      targetDate,
      didRun:
        false,
      generationResult:
        null,
    };
  }

  const generationResult =
    await generateDueRecurringTransactions({
      trigger:
        RecurringGenerationTrigger.LOGIN,

      userId,
      targetDate,
    });

  /*
   * Finanční stránku nevykreslíme s vědomě
   * neúplnými daty. Příští hodinový scheduler
   * nebo další request se o catch-up pokusí znovu.
   */
  if (
    generationResult.status !==
      RecurringGenerationRunStatus.SUCCESS ||
    generationResult.remainingDueCount > 0
  ) {
    throw new Error(
      "Synchronizaci pravidelných transakcí se nepodařilo dokončit.",
    );
  }

  return {
    targetDate,
    didRun:
      true,
    generationResult,
  };
}

/**
 * Zajistí, že má uživatel zpracované všechny
 * splatné pravidelné transakce až do dneška.
 */
export async function ensureUserRecurringTransactionsCurrent(
  userId: string,
): Promise<EnsureUserRecurringTransactionsResult> {
  const normalizedUserId =
    userId.trim();

  if (!normalizedUserId) {
    throw new Error(
      "Pro synchronizaci chybí ID uživatele.",
    );
  }

  const targetDate =
    dateToDateOnlyInTimeZone(
      new Date(),
      HISTORY_TIME_ZONE,
    );

  const inFlightKey =
    `${normalizedUserId}:${targetDate}`;

  const existingPromise =
    inFlightEnsures.get(
      inFlightKey,
    );

  if (existingPromise) {
    return existingPromise;
  }

  const ensurePromise =
    ensureUserRecurringTransactionsCurrentInternal(
      normalizedUserId,
      targetDate,
    );

  inFlightEnsures.set(
    inFlightKey,
    ensurePromise,
  );

  try {
    return await ensurePromise;
  } finally {
    /*
     * Kontrolujeme konkrétní Promise, aby starší
     * dokončený běh nesmazal případný nový běh
     * vložený pod stejným klíčem.
     */
    if (
      inFlightEnsures.get(
        inFlightKey,
      ) === ensurePromise
    ) {
      inFlightEnsures.delete(
        inFlightKey,
      );
    }
  }
}