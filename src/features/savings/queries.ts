import { prisma } from "@/lib/prisma";

import {
  requireWalletAccess,
} from "@/lib/auth-utils";

import {
  utcDateToDateOnly,
} from "@/lib/dateOnly";

import type {
  HistoryPeriod,
} from "@/lib/history/period";

import type {
  SavingsContributionItem,
  SavingsPageData,
} from "./types";

interface GetSavingsPageDataInput {
  walletId: string;

  period: Pick<
    HistoryPeriod,
    | "start"
    | "endExclusive"
    | "key"
    | "label"
  >;
}

/**
 * Cíle a jejich celkový progress jsou globální.
 *
 * Seznam vkladů obsahuje pouze příspěvky
 * z právě vybraného měsíce.
 */
export async function getSavingsPageData({
  walletId,
  period,
}: GetSavingsPageDataInput): Promise<SavingsPageData[]> {
  await requireWalletAccess(
    walletId,
  );

  const goalsDb =
    await prisma.savingsGoal.findMany({
      where: {
        walletId,
      },

      orderBy: {
        createdAt: "asc",
      },

      select: {
        id: true,
        name: true,
        targetAmount: true,
      },
    });

  if (
    goalsDb.length === 0
  ) {
    return [];
  }

  const goalIds =
    goalsDb.map(
      (goal) =>
        goal.id,
    );

  const [
    totalsDb,
    monthlyContributionsDb,
  ] = await Promise.all([
    /*
     * Globální součet všech vkladů.
     * Není omezen vybraným měsícem.
     */
    prisma.savingsContribution.groupBy({
      by: [
        "savingsGoalId",
      ],

      where: {
        savingsGoalId: {
          in: goalIds,
        },
      },

      _sum: {
        amount: true,
      },
    }),

    /*
     * Historický seznam pouze pro
     * právě zvolený měsíc.
     */
    prisma.savingsContribution.findMany({
      where: {
        savingsGoalId: {
          in: goalIds,
        },

        date: {
          gte:
            period.start,

          lt:
            period.endExclusive,
        },
      },

      orderBy: [
        {
          date: "desc",
        },
        {
          createdAt: "desc",
        },
      ],

      select: {
        id: true,
        amount: true,
        date: true,
        savingsGoalId: true,
      },
    }),
  ]);

  const totalByGoal =
    new Map(
      totalsDb.map(
        (row) => [
          row.savingsGoalId,
          row._sum.amount ?? 0,
        ] as const,
      ),
    );

  const contributionsByGoal =
    new Map<
      string,
      SavingsContributionItem[]
    >();

  monthlyContributionsDb.forEach(
    (contribution) => {
      const itemDate =
        new Intl.DateTimeFormat(
          "cs-CZ",
          {
            day: "numeric",
            month: "long",
            timeZone: "UTC",
          },
        ).format(
          contribution.date,
        );

      const item:
        SavingsContributionItem = {
        id:
          contribution.id,

        label:
          `Vklad (${itemDate})`,

        amount:
          contribution.amount,

        rawDate:
          utcDateToDateOnly(
            contribution.date,
          ),
      };

      const existingItems =
        contributionsByGoal.get(
          contribution.savingsGoalId,
        );

      if (existingItems) {
        existingItems.push(
          item,
        );

        return;
      }

      contributionsByGoal.set(
        contribution.savingsGoalId,
        [item],
      );
    },
  );

  return goalsDb.map(
    (goalDb) => {
      const monthlyItems =
        contributionsByGoal.get(
          goalDb.id,
        ) ?? [];

      return {
        goal: {
          id:
            goalDb.id,

          name:
            goalDb.name,

          /*
           * Celkový progress cíle se při změně
           * měsíce nemění.
           */
          currentAmount:
            totalByGoal.get(
              goalDb.id,
            ) ?? 0,

          targetAmount:
            goalDb.targetAmount,

          icon:
            "piggy-bank",
        },

        /*
         * Protože query obsahuje pouze jeden
         * měsíc, vznikne maximálně jedna skupina.
         */
        groups:
          monthlyItems.length > 0
            ? [
                {
                  id:
                    period.key,

                  monthLabel:
                    period.label,

                  items:
                    monthlyItems,
                },
              ]
            : [],
      };
    },
  );
}