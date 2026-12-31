import type { Prisma } from "@prisma/client";

import { ActionError } from "@/lib/action-result";
import { dateOnlyToUtcDate, todayDateOnly } from "@/lib/date-only";
import { toNumber } from "@/lib/decimal";
import { formatCurrency } from "@/lib/formatters";

import { netSavedAmount } from "./goal-balance";
import { withSavingsGoalBalanceCheck } from "./goal-movements";

/**
 * Vybere naspořené peníze zpět a cíl skryje.
 *
 * Vklady a výběry v historii zůstanou. Kdybychom je smazali, zmizely by
 * zpětně z odloženého v minulých měsících a volné peníze peněženky by
 * najednou vyskočily. Výběr proto napodobí zrušení spořicího účtu.
 *
 * @param withdrawSaved potvrzení výběru z okna, bez něj jde smazat jen
 *   prázdný cíl.
 * @throws {ActionError} když cíl není, nebo má peníze a výběr nebyl
 *   potvrzený.
 */
export async function withdrawAndDeleteSavingsGoal(
  tx: Prisma.TransactionClient,
  walletId: string,
  goalId: string,
  withdrawSaved: boolean,
  // Výběr zapíšeme za toho, kdo cíl maže.
  createdById: string,
): Promise<void> {
  const goal = await tx.savingsGoal.findFirst({
    where: { id: goalId, walletId, deletedAt: null },
    select: { id: true },
  });

  if (!goal) {
    throw new ActionError("Cíl spoření nebyl nalezen.");
  }

  // Kontrola cíl zamkne, souběžný vklad proto počká a výběr vezme i jeho částku.
  await withSavingsGoalBalanceCheck(tx, walletId, goal.id, async () => {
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

      const today = dateOnlyToUtcDate(todayDateOnly());
      // Výběr dáme na dnešek, nebo na pozdější datum vkladu zapsaného dopředu, jinak by byl cíl do té doby v minusu.
      const date = movements.reduce(
        (latest, movement) => (movement.date > latest ? movement.date : latest),
        today,
      );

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

    await tx.savingsGoal.update({
      where: { id: goal.id },
      data: { deletedAt: new Date() },
    });

    // Cíl odepneme všem členům, Přehled jim pak ukáže jiný.
    await tx.walletMember.updateMany({
      where: { walletId, pinnedGoalId: goal.id },
      data: { pinnedGoalId: null },
    });

    // Pravidelné vklady ukončíme, už vytvořené vklady v historii zůstanou.
    await tx.recurringTransaction.deleteMany({
      where: { savingsGoalId: goal.id },
    });

    // Řádky rozpracovaného importu od cíle odpojíme, aby ho už nenabízely.
    await tx.transactionImportRow.updateMany({
      where: { savingsGoalId: goal.id },
      data: { savingsGoalId: null },
    });
  });
}
