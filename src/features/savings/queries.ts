import { cache } from "react";

import type { Prisma } from "@prisma/client";

import { parseRecurrenceFrequency } from "@/features/recurring-transactions/recurrence";
import { roundMoneyAmount } from "@/lib/amount";
import { requireWalletAccess } from "@/lib/auth-utils";
import {
  APP_TIME_ZONE,
  dateToDateOnlyInTimeZone,
  utcDateToDateOnly,
  type DateOnlyString,
} from "@/lib/date-only";
import { toNumber } from "@/lib/decimal";
import { capitalizeFirstLetter } from "@/lib/formatters";
import { formatMonthName } from "@/lib/month-format";
import { getCurrentMonthKey, type MonthKey } from "@/lib/month-period";
import { prisma } from "@/lib/prisma";
import {
  isWalletShared,
  RECORD_AUTHOR_SELECT,
  toRecordAuthor,
} from "@/lib/record-author";
import {
  isSavingsMovementType,
  parseTransactionKind,
} from "@/lib/transaction-type";

import {
  awaitsCelebration,
  netSavedByGoal,
  netSavedInMonth,
} from "./goal-balance";
import { buildGoalForecast } from "./goal-forecast";
import { buildGoalHistory } from "./goal-history";
import { parseGoalIconId } from "./savings-display";
import type {
  PendingGoalCelebration,
  SavingsContributionGroup,
  SavingsGoalDetailData,
  SavingsGoalListEntry,
  SavingsPageData,
} from "./types";

// Vklad kladně, výběr záporně.
interface SignedMovement {
  date: DateOnlyString;
  amount: number;
}

const GOAL_SELECT = {
  id: true,
  name: true,
  icon: true,
  color: true,
  targetAmount: true,
  pinned: true,
  createdAt: true,
  recurringDeposits: {
    select: { id: true, amount: true, frequency: true, status: true },
    orderBy: { createdAt: "asc" },
  },
} satisfies Prisma.SavingsGoalSelect;

/**
 * Vrátí naspořenou částku a odhad splnění cíle, stejně pro seznam
 * i detail.
 */
function summarizeGoal(
  goalDb: Prisma.SavingsGoalGetPayload<{ select: typeof GOAL_SELECT }>,
  movements: readonly SignedMovement[],
  nowMonthKey: MonthKey,
): SavingsGoalListEntry {
  const currentAmount = roundMoneyAmount(
    movements.reduce((sum, movement) => sum + movement.amount, 0),
  );
  const targetAmount = toNumber(goalDb.targetAmount);
  // Za vznik cíle bereme měsíc založení, nebo dřívější měsíc nejstaršího pohybu.
  const createdMonthKey = dateToDateOnlyInTimeZone(
    goalDb.createdAt,
    APP_TIME_ZONE,
  ).slice(0, 7);
  const oldestMovementMonthKey = movements
    .map((movement) => movement.date.slice(0, 7))
    .reduce(
      (oldest, monthKey) => (monthKey < oldest ? monthKey : oldest),
      createdMonthKey,
    );

  return {
    goal: {
      id: goalDb.id,
      name: goalDb.name,
      icon: parseGoalIconId(goalDb.icon),
      color: goalDb.color,
      pinned: goalDb.pinned,
      currentAmount,
      targetAmount,
      recurringDeposits: goalDb.recurringDeposits.map((deposit) => ({
        id: deposit.id,
        amount: toNumber(deposit.amount),
        frequency: parseRecurrenceFrequency(deposit.frequency),
        // Skončený plán mažeme, v databázi proto zbývá jen aktivní, nebo pozastavený.
        status: deposit.status === "PAUSED" ? "PAUSED" : "ACTIVE",
      })),
    },
    forecast: buildGoalForecast({
      targetAmount,
      currentAmount,
      movements,
      firstMonthKey: oldestMovementMonthKey,
      currentMonthKey: nowMonthKey,
    }),
  };
}

/**
 * Vrátí cíle peněženky s naspořenou částkou a odhadem splnění a kolik se
 * do nich odložilo v aktuálním měsíci.
 */
export async function getSavingsGoals(
  walletId: string,
): Promise<SavingsPageData> {
  await requireWalletAccess(walletId);

  return loadSavingsGoals(walletId);
}

/**
 * Vrátí totéž co `getSavingsGoals`, ale bez kontroly přístupu. Tu musí
 * udělat volající, např. kontext asistenta v API.
 */
export async function loadSavingsGoals(
  walletId: string,
): Promise<SavingsPageData> {
  const goalsDb = await prisma.savingsGoal.findMany({
    where: { walletId, deletedAt: null },
    orderBy: { createdAt: "asc" },
    select: GOAL_SELECT,
  });

  if (goalsDb.length === 0) {
    return { goals: [], savedThisMonth: 0 };
  }

  /*
   * Odhad potřebuje data pohybů, proto je načteme celé, ne jen součty.
   * U spoření jich bývá málo.
   */
  const movementsDb = await prisma.transaction.findMany({
    where: { walletId, savingsGoalId: { in: goalsDb.map((goal) => goal.id) } },
    select: { savingsGoalId: true, type: true, amount: true, date: true },
  });

  const movementsByGoal = new Map<string, SignedMovement[]>();

  for (const movement of movementsDb) {
    const type = parseTransactionKind(movement.type);

    if (!movement.savingsGoalId || !isSavingsMovementType(type)) {
      continue;
    }

    const amount = toNumber(movement.amount);
    const goalMovements = movementsByGoal.get(movement.savingsGoalId) ?? [];
    goalMovements.push({
      date: utcDateToDateOnly(movement.date),
      amount: type === "deposit" ? amount : -amount,
    });
    movementsByGoal.set(movement.savingsGoalId, goalMovements);
  }

  const nowMonthKey = getCurrentMonthKey();

  return {
    goals: goalsDb.map((goalDb) =>
      summarizeGoal(goalDb, movementsByGoal.get(goalDb.id) ?? [], nowMonthKey),
    ),
    savedThisMonth: netSavedInMonth(
      [...movementsByGoal.values()].flat(),
      nowMonthKey,
    ),
  };
}

/**
 * Vrátí detail cíle: vklady a výběry po měsících od nejnovějšího, odhad
 * splnění a stav na konci měsíců pro graf.
 *
 * Volá ji stránka i její titulek, `cache()` proto dotaz provede jednou.
 *
 * @returns `null` u cizího nebo smazaného cíle.
 */
export const getSavingsGoalDetail = cache(
  async (
    walletId: string,
    goalId: string,
  ): Promise<SavingsGoalDetailData | null> => {
    await requireWalletAccess(walletId);

    const goalDb = await prisma.savingsGoal.findFirst({
      where: { id: goalId, walletId, deletedAt: null },
      select: GOAL_SELECT,
    });

    if (!goalDb) {
      return null;
    }

    const movementsDb = await prisma.transaction.findMany({
      where: { walletId, savingsGoalId: goalDb.id },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        type: true,
        amount: true,
        date: true,
        createdBy: RECORD_AUTHOR_SELECT,
      },
    });

    const isShared = await isWalletShared(walletId);
    const dayFormatter = new Intl.DateTimeFormat("cs-CZ", {
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    });

    const groups: SavingsContributionGroup[] = [];
    const signedMovements: SignedMovement[] = [];

    for (const movement of movementsDb) {
      const type = parseTransactionKind(movement.type);

      // Dotaz vrací jen pohyby cíle, podmínkou jen zúžíme typ pro TypeScript.
      if (!isSavingsMovementType(type)) {
        continue;
      }

      const amount = toNumber(movement.amount);
      const rawDate = utcDateToDateOnly(movement.date);
      const monthKey: MonthKey = rawDate.slice(0, 7);

      signedMovements.push({
        date: rawDate,
        amount: type === "deposit" ? amount : -amount,
      });

      // Pohyby jdou od nejnovějšího, skupinu jejich měsíce proto stačí hledat na konci.
      let group = groups.at(-1);

      if (group?.id !== monthKey) {
        group = {
          id: monthKey,
          monthLabel: capitalizeFirstLetter(
            formatMonthName(monthKey, { month: "long", year: "numeric" }),
          ),
          items: [],
        };

        groups.push(group);
      }

      group.items.push({
        id: movement.id,
        type,
        dateLabel: dayFormatter.format(movement.date),
        amount,
        rawDate,
        author: toRecordAuthor(movement.createdBy, isShared),
      });
    }

    const nowMonthKey = getCurrentMonthKey();

    return {
      ...summarizeGoal(goalDb, signedMovements, nowMonthKey),
      groups,
      history: buildGoalHistory({
        movements: signedMovements,
        currentMonthKey: nowMonthKey,
      }),
    };
  },
);

/**
 * Vrátí splněné cíle peněženky, které čekají na gratulaci.
 *
 * Volá ji layout peněženky, který už ověřil přístup. Gratulace tak přijde
 * na kterékoli stránce, ať se cíl splnil jakkoli.
 */
export async function getPendingGoalCelebrations(
  walletId: string,
): Promise<PendingGoalCelebration[]> {
  const goals = await prisma.savingsGoal.findMany({
    where: { walletId, deletedAt: null },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      targetAmount: true,
      celebratedTarget: true,
    },
  });

  if (goals.length === 0) {
    return [];
  }

  const totals = await prisma.transaction.groupBy({
    by: ["savingsGoalId", "type"],
    where: { savingsGoalId: { in: goals.map((goal) => goal.id) } },
    _sum: { amount: true },
  });

  const savedByGoal = netSavedByGoal(
    totals.map((row) => ({
      savingsGoalId: row.savingsGoalId,
      type: row.type,
      amount: toNumber(row._sum.amount),
    })),
  );

  return goals.flatMap((goal) => {
    const targetAmount = toNumber(goal.targetAmount);
    const celebratedTarget =
      goal.celebratedTarget === null ? null : toNumber(goal.celebratedTarget);
    const savedAmount = savedByGoal.get(goal.id) ?? 0;

    return awaitsCelebration(savedAmount, targetAmount, celebratedTarget)
      ? [{ id: goal.id, name: goal.name, targetAmount, savedAmount }]
      : [];
  });
}
