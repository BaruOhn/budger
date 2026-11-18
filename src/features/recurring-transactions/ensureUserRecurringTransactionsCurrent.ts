import {
  RecurringOccurrenceStatus,
  RecurringTransactionStatus,
} from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/decimal";

import { dateOnlyToUtcDate, dateToDateOnlyInTimeZone } from "@/lib/dateOnly";

import { HISTORY_TIME_ZONE } from "@/lib/history/period";

import {
  getDueOccurrenceSchedule,
  parseRecurrenceFrequency,
} from "./recurrence";

interface DuePlan {
  id: string;
  name: string;
  amount: number;
  type: string;
  frequency: string;
  anchorDate: Date;
  nextDate: Date;
  endsAt: Date | null;
  walletId: string;
  categoryId: string;
}

/**
 * Vytvoří transakce za všechny splatné termíny jednoho plánu.
 *
 * Plán nejprve „zabereme“ posunutím nextDate s podmínkou na
 * původní hodnotu. Souběžný požadavek na stejném řádku počká,
 * podmínka už pro něj neplatí a plán přeskočí – každý termín
 * tak vznikne právě jednou bez zámků a serializovatelné izolace.
 */
async function generateDueOccurrences(plan: DuePlan, today: Date) {
  const schedule = getDueOccurrenceSchedule({
    anchorDate: plan.anchorDate,
    nextDate: plan.nextDate,
    frequency: parseRecurrenceFrequency(plan.frequency),
    throughDate: today,
    endsAt: plan.endsAt,
  });

  await prisma.$transaction(async (tx) => {
    const claimed = await tx.recurringTransaction.updateMany({
      where: {
        id: plan.id,
        status: RecurringTransactionStatus.ACTIVE,
        nextDate: plan.nextDate,
      },
      data: {
        nextDate: schedule.nextDate,
        status: schedule.hasEnded
          ? RecurringTransactionStatus.ENDED
          : RecurringTransactionStatus.ACTIVE,
      },
    });

    if (claimed.count === 0) {
      return;
    }

    for (const scheduledDate of schedule.dueDates) {
      await tx.recurringTransactionOccurrence.create({
        data: {
          scheduledDate,
          status: RecurringOccurrenceStatus.GENERATED,
          recurringTransaction: { connect: { id: plan.id } },
          transaction: {
            create: {
              walletId: plan.walletId,
              categoryId: plan.categoryId,
              amount: plan.amount,
              type: plan.type,
              date: scheduledDate,
              note: plan.name,
            },
          },
        },
      });
    }
  });
}

/**
 * Dogeneruje transakce ze všech aktivních plánů uživatele,
 * které jsou splatné do dneška (v časovém pásmu aplikace).
 *
 * Volá se při přístupu k datům peněženky – transakce tak
 * vznikají až ve chvíli, kdy je uživatel může vidět,
 * a není potřeba žádný plánovač na pozadí.
 */
export async function ensureUserRecurringTransactionsCurrent(
  userId: string,
): Promise<void> {
  const today = dateOnlyToUtcDate(
    dateToDateOnlyInTimeZone(new Date(), HISTORY_TIME_ZONE),
  );

  const duePlans = await prisma.recurringTransaction.findMany({
    where: {
      status: RecurringTransactionStatus.ACTIVE,
      nextDate: { lte: today },
      wallet: { userId },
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
      walletId: true,
      categoryId: true,
    },
  });

  for (const plan of duePlans) {
    /*
     * Chyba jednoho plánu nesmí zablokovat celou peněženku.
     * Plán zůstane splatný a zkusí se znovu při dalším požadavku.
     */
    try {
      await generateDueOccurrences(
        { ...plan, amount: toNumber(plan.amount) },
        today,
      );
    } catch (error) {
      console.error(
        `[RECURRING] Plán ${plan.id} se nepodařilo zpracovat.`,
        error,
      );
    }
  }
}
