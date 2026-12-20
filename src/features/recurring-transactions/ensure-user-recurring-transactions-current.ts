import {
  RecurringOccurrenceStatus,
  RecurringTransactionStatus,
} from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/decimal";

import { dateOnlyToUtcDate, dateToDateOnlyInTimeZone } from "@/lib/date-only";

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
  categoryId: string | null;

  // Cíl pravidelného vkladu (SAV-6); u příjmu a výdaje null.
  savingsGoalId: string | null;
  tagIds: string[];

  // Autor plánu – vytvořené transakce dostanou stejného (NEW-8 S4).
  createdById: string | null;
}

/**
 * Vytvoří transakce za všechny splatné termíny jednoho plánu.
 *
 * Plán nejprve „zabereme“ posunutím nextDate s podmínkou na
 * původní hodnotu. Souběžný požadavek na stejném řádku počká,
 * podmínka už pro něj neplatí a plán přeskočí – každý termín
 * tak vznikne právě jednou bez zámků a serializovatelné izolace.
 *
 * Plán, kterému po posledním termínu nezbývá žádný další, se
 * smaže (rozhodnuto 30. 11. 2026). Vytvořené transakce zůstanou,
 * smažou se jen záznamy termínů, protože vazba vede od nich.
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
                  /*
                   * Pravidelný vklad (SAV-6): vklad do cíle bez kategorie
                   * a štítků jako každý jiný. Bez poznámky – v seznamu
                   * transakcí se pak jmenuje podle cíle.
                   */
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
                  // Štítky plánu dostane každá vytvořená transakce.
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
 * (v časovém pásmu aplikace) ve všech peněženkách, kterých je uživatel
 * vlastníkem nebo členem (NEW-8). Sdílenou peněženku tak doplní
 * kterýkoli člen, který ji otevře.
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

  /*
   * Pozastavený plán, jehož datum ukončení už uplynulo, nemá žádný
   * další termín (při obnovení by se všechny přeskočily) – smaže se
   * stejně jako aktivní plán po posledním termínu.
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

      // Vytvořené transakce mají autora plánu (NEW-8 S4).
      createdById: true,
      tags: { select: { id: true } },
    },
  });

  for (const plan of duePlans) {
    /*
     * Chyba jednoho plánu nesmí zablokovat celou peněženku.
     * Plán zůstane splatný a zkusí se znovu při dalším požadavku.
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
