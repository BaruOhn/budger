import {
  RecurringOccurrenceStatus,
  RecurringTransactionStatus,
} from "@prisma/client";

import {
  APP_TIME_ZONE,
  dateOnlyToUtcDate,
  dateToDateOnlyInTimeZone,
} from "@/lib/date-only";
import { toNumber } from "@/lib/decimal";
import { prisma } from "@/lib/prisma";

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
  // Platba má kategorii, vklad místo ní cíl spoření.
  categoryId: string | null;
  savingsGoalId: string | null;
  tagIds: string[];
  createdById: string | null;
}

/**
 * Vytvoří transakce za všechny splatné termíny jednoho plánu.
 *
 * Plán nejprve „zabereme“ posunutím `nextDate` s podmínkou na původní
 * hodnotu. Souběžný požadavek na stejném řádku počká, podmínka už pro
 * něj neplatí a plán přeskočí. Každý termín tak vznikne právě jednou bez
 * zámků a serializovatelné izolace.
 *
 * Plán, kterému po posledním termínu nezbývá další, smažeme. Vytvořené
 * transakce zůstanou, zmizí jen záznamy termínů, protože vazba vede
 * od nich.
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
      data: { nextDate: schedule.nextDate },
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
            create: plan.savingsGoalId
              ? {
                  // Bez poznámky se vklad v seznamu transakcí jmenuje podle cíle.
                  walletId: plan.walletId,
                  savingsGoalId: plan.savingsGoalId,
                  createdById: plan.createdById,
                  amount: plan.amount,
                  type: "deposit",
                  date: scheduledDate,
                }
              : {
                  walletId: plan.walletId,
                  categoryId: plan.categoryId,
                  createdById: plan.createdById,
                  amount: plan.amount,
                  type: plan.type,
                  date: scheduledDate,
                  note: plan.name,
                  tags: { connect: plan.tagIds.map((id) => ({ id })) },
                },
          },
        },
      });
    }

    if (schedule.hasEnded) {
      await tx.recurringTransaction.delete({ where: { id: plan.id } });
    }
  });
}

/**
 * Dogeneruje transakce ze všech aktivních plánů splatných do dneška
 * ve všech peněženkách, kterých je uživatel členem. Sdílenou peněženku
 * tak doplní kterýkoli člen, který ji otevře.
 *
 * Funkci voláme při přístupu k datům peněženky. Transakce tak vznikají,
 * až když je uživatel může vidět, a nepotřebujeme plánovač na pozadí.
 */
export async function ensureUserRecurringTransactionsCurrent(
  userId: string,
): Promise<void> {
  const today = dateOnlyToUtcDate(
    dateToDateOnlyInTimeZone(new Date(), APP_TIME_ZONE),
  );

  /*
   * Pozastavenému plánu s uplynulým datem ukončení nezbývá žádný termín
   * (při obnovení by se všechny přeskočily), proto ho smažeme stejně jako
   * aktivní plán po posledním termínu.
   */
  await prisma.recurringTransaction.deleteMany({
    where: {
      status: RecurringTransactionStatus.PAUSED,
      endsAt: { lt: today },
      wallet: { members: { some: { userId } } },
    },
  });

  const duePlans = await prisma.recurringTransaction.findMany({
    where: {
      status: RecurringTransactionStatus.ACTIVE,
      nextDate: { lte: today },
      wallet: { members: { some: { userId } } },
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
      savingsGoalId: true,
      // Vytvořené transakce mají autora plánu.
      createdById: true,
      tags: { select: { id: true } },
    },
  });

  for (const plan of duePlans) {
    /*
     * Chyba jednoho plánu nesmí zablokovat celou peněženku. Plán zůstane
     * splatný a zkusíme ho znovu při dalším požadavku.
     */
    try {
      await generateDueOccurrences(
        {
          ...plan,
          amount: toNumber(plan.amount),
          tagIds: plan.tags.map((tag) => tag.id),
        },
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
