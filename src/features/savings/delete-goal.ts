import type { Prisma } from "@prisma/client";

import { ActionError } from "@/lib/action-result";

import { toNumber } from "@/lib/decimal";

import { dateOnlyToUtcDate, dateToDateOnlyInTimeZone } from "@/lib/date-only";

import { formatCurrency } from "@/lib/formatters";

import { HISTORY_TIME_ZONE } from "@/lib/history/period";

import { netSavedAmount } from "./goal-balance";
import { withSavingsGoalBalanceCheck } from "./goal-movements";

/**
 * Smazání cíle (SAV-3) uvnitř databázové transakce. Cíl se jen skryje
 * (`deletedAt`), jeho vklady a výběry zůstanou v historii transakcí.
 * Kdyby se smazaly, zmizely by zpětně z „Odloženo“ minulých měsíců
 * a volné peníze peněženky by najednou vyskočily nahoru.
 *
 * Naspořené peníze se proto nejdřív vyberou zpět výběrem s dnešním
 * datem – jako když se spořicí účet zruší a peníze se převedou zpět.
 * `withdrawSaved` potvrzuje, že uživatel výběr v okně odsouhlasil;
 * bez něj jde smazat jen prázdný cíl.
 *
 * Vrací vybranou částku (0, když byl cíl prázdný).
 */
export async function withdrawAndDeleteSavingsGoal(
  tx: Prisma.TransactionClient,
  walletId: string,
  goalId: string,
  withdrawSaved: boolean,

  // Kdo cíl maže – je autorem výběru (NEW-8 S4).
  createdById: string,
): Promise<number> {
  const goal = await tx.savingsGoal.findFirst({
    where: { id: goalId, walletId, deletedAt: null },

    select: { id: true },
  });

  if (!goal) {
    throw new ActionError("Cíl spoření nebyl nalezen.");
  }

  // Zámek cíle: souběžný vklad počká a výběr pak vezme i jeho částku.
  return withSavingsGoalBalanceCheck(tx, walletId, goal.id, async () => {
    const movements = await tx.transaction.findMany({
      where: { savingsGoalId: goal.id },

      select: { type: true, amount: true, date: true },
    });

    const saved = netSavedAmount(
      movements.map((movement) => ({
        type: movement.type,
        amount: toNumber(movement.amount),
      })),
    );

    if (saved > 0) {
      if (!withdrawSaved) {
        throw new ActionError(
          `V cíli je naspořeno ${formatCurrency(saved)}. Před smazáním je potřeba peníze vybrat.`,
        );
      }

      /*
       * Dnešní datum; jen když má cíl vklad s pozdějším datem (v rámci
       * měsíce jde zadat), výběr dostane jeho datum, aby cíl ani na
       * chvíli nebyl v minusu.
       */
      const today = dateOnlyToUtcDate(
        dateToDateOnlyInTimeZone(new Date(), HISTORY_TIME_ZONE),
      );

      const date = movements.reduce(
        (latest, movement) => (movement.date > latest ? movement.date : latest),
        today,
      );

      // Výběr jako každý jiný (rozhodnutí 2): bez kategorie, s cílem.
      await tx.transaction.create({
        data: {
          walletId,
          savingsGoalId: goal.id,
          createdById,
          type: "withdrawal",
          amount: saved,
          date,
        },
      });
    }

    // Smazaný cíl už nesmí zůstat připnutý na Přehledu.
    await tx.savingsGoal.update({
      where: { id: goal.id },

      data: { deletedAt: new Date(), pinned: false },
    });

    /*
     * Pravidelný vklad do smazaného cíle končí (SAV-6). Vklady, které
     * už vytvořil, zůstávají v historii jako ostatní pohyby cíle.
     */
    await tx.recurringTransaction.deleteMany({
      where: { savingsGoalId: goal.id },
    });

    // Rozpracovaný import ho už jako cíl vkladu nenabídne.
    await tx.transactionImportRow.updateMany({
      where: { savingsGoalId: goal.id },

      data: { savingsGoalId: null },
    });

    return saved;
  });
}
