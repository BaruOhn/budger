import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/decimal";

import { requireWalletAccess } from "@/lib/auth-utils";

import { utcDateToDateOnly } from "@/lib/dateOnly";

import type { HistoryPeriod } from "@/lib/history/period";

import {
  isSavingsMovementType,
  parseTransactionKind,
} from "@/lib/transaction-type";

import { netSavedByGoal } from "./goal-balance";

import type { SavingsContributionItem, SavingsPageData } from "./types";

interface GetSavingsPageDataInput {
  walletId: string;

  period: Pick<HistoryPeriod, "start" | "endExclusive" | "key" | "label">;
}

/**
 * Cíle a jejich celkový progress jsou globální.
 *
 * Seznam obsahuje pouze vklady a výběry
 * z právě vybraného měsíce.
 */
export async function getSavingsPageData({
  walletId,
  period,
}: GetSavingsPageDataInput): Promise<SavingsPageData[]> {
  await requireWalletAccess(walletId);

  const goalsDb = await prisma.savingsGoal.findMany({
    where: { walletId },

    orderBy: { createdAt: "asc" },

    select: { id: true, name: true, targetAmount: true, pinned: true },
  });

  if (goalsDb.length === 0) {
    return [];
  }

  const goalIds = goalsDb.map((goal) => goal.id);

  const [totalsDb, monthlyContributionsDb] = await Promise.all([
    /*
     * Globální součet vkladů a výběrů (vklady a výběry jsou
     * transakce s vyplněným cílem). Není omezen vybraným měsícem.
     */
    prisma.transaction.groupBy({
      by: ["savingsGoalId", "type"],

      where: { walletId, savingsGoalId: { in: goalIds } },

      _sum: { amount: true },
    }),

    /*
     * Historický seznam pouze pro
     * právě zvolený měsíc.
     */
    prisma.transaction.findMany({
      where: {
        walletId,

        savingsGoalId: { in: goalIds },

        date: {
          gte: period.start,

          lt: period.endExclusive,
        },
      },

      orderBy: [{ date: "desc" }, { createdAt: "desc" }],

      select: {
        id: true,
        type: true,
        amount: true,
        date: true,
        savingsGoalId: true,
      },
    }),
  ]);

  // Naspořeno = vklady − výběry.
  const totalByGoal = netSavedByGoal(
    totalsDb.map((row) => ({
      savingsGoalId: row.savingsGoalId,
      type: row.type,
      amount: toNumber(row._sum.amount),
    })),
  );

  const contributionsByGoal = new Map<string, SavingsContributionItem[]>();

  monthlyContributionsDb.forEach((contribution) => {
    const type = parseTransactionKind(contribution.type);

    // Dotaz vrací jen pohyby cílů; kontrola zúží typy pro TypeScript.
    if (!contribution.savingsGoalId || !isSavingsMovementType(type)) {
      return;
    }

    const itemDate = new Intl.DateTimeFormat("cs-CZ", {
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }).format(contribution.date);

    const item: SavingsContributionItem = {
      id: contribution.id,

      type,

      label: `${type === "deposit" ? "Vklad" : "Výběr"} (${itemDate})`,

      amount: toNumber(contribution.amount),

      rawDate: utcDateToDateOnly(contribution.date),
    };

    const existingItems = contributionsByGoal.get(contribution.savingsGoalId);

    if (existingItems) {
      existingItems.push(item);

      return;
    }

    contributionsByGoal.set(contribution.savingsGoalId, [item]);
  });

  return goalsDb.map((goalDb) => {
    const monthlyItems = contributionsByGoal.get(goalDb.id) ?? [];

    return {
      goal: {
        id: goalDb.id,

        name: goalDb.name,

        pinned: goalDb.pinned,

        /*
         * Celkový progress cíle se při změně
         * měsíce nemění.
         */
        currentAmount: totalByGoal.get(goalDb.id) ?? 0,

        targetAmount: toNumber(goalDb.targetAmount),

        icon: "piggy-bank",
      },

      /*
       * Protože query obsahuje pouze jeden
       * měsíc, vznikne maximálně jedna skupina.
       */
      groups:
        monthlyItems.length > 0
          ? [
              {
                id: period.key,

                monthLabel: period.label,

                items: monthlyItems,
              },
            ]
          : [],
    };
  });
}
