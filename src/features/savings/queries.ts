import { cache } from "react";

import type { Prisma } from "@prisma/client";

import { parseRecurrenceFrequency } from "@/features/recurring-transactions/recurrence";
import { roundMoneyAmount } from "@/lib/amount";
import { requireWalletAccess } from "@/lib/auth-utils";
import { formatDayMonth } from "@/lib/date-label";
import {
  APP_TIME_ZONE,
  dateToDateOnlyInTimeZone,
  utcDateToDateOnly,
  type DateOnlyString,
} from "@/lib/date-only";
import { toNumber } from "@/lib/decimal";
import { capitalizeFirstLetter } from "@/lib/formatters";
import { formatMonthYear } from "@/lib/month-format";
import { getCurrentMonthKey, type MonthKey } from "@/lib/month-period";
import { prisma } from "@/lib/prisma";
import {
  isWalletShared,
  RECORD_AUTHOR_SELECT,
  toRecordAuthor,
} from "@/lib/record-author";
import { NEWEST_TRANSACTIONS_FIRST } from "@/lib/transaction-order";
import {
  isSavingsMovementType,
  parseTransactionKind,
  signedForGoal,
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
  SavingsGoalDetailData,
  SavingsGoalListEntry,
  SavingsGoalOption,
  SavingsGoalsData,
  SavingsMovement,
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
  createdAt: true,
  recurringDeposits: {
    select: { id: true, amount: true, frequency: true, status: true },
    orderBy: { createdAt: "asc" },
  },
} satisfies Prisma.SavingsGoalSelect;

/**
 * Načte cíle spoření pro výběr v pořadí, v jakém je ukazuje stránka
 * Spoření. Přístup k peněžence ověřuje volající.
 */
export async function getSavingsGoalOptions(
  walletId: string,
): Promise<SavingsGoalOption[]> {
  const goals = await prisma.savingsGoal.findMany({
    where: { walletId, deletedAt: null },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, icon: true, color: true },
  });

  return goals.map((goal) => ({ ...goal, icon: parseGoalIconId(goal.icon) }));
}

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
  const { member } = await requireWalletAccess(walletId);

  return {
    ...(await loadSavingsGoals(walletId)),
    pinnedGoalId: member.pinnedGoalId,
  };
}

/**
 * Vrátí cíle jako `getSavingsGoals`, ale bez připnutí a bez kontroly
 * přístupu. Tu musí udělat volající (kontext asistenta, tipy na Přehledu).
 */
export async function loadSavingsGoals(
  walletId: string,
): Promise<SavingsGoalsData> {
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

  const movements = movementsDb.flatMap((movement) => {
    const type = parseTransactionKind(movement.type);

    // Dotaz vrací jen pohyby cílů, podmínkou jen zúžíme typ pro TypeScript.
    return isSavingsMovementType(type)
      ? [
          {
            goalId: movement.savingsGoalId,
            date: utcDateToDateOnly(movement.date),
            amount: signedForGoal(type, toNumber(movement.amount)),
          },
        ]
      : [];
  });
  const movementsByGoal = Map.groupBy(movements, (movement) => movement.goalId);
  const nowMonthKey = getCurrentMonthKey();

  return {
    goals: goalsDb.map((goalDb) =>
      summarizeGoal(goalDb, movementsByGoal.get(goalDb.id) ?? [], nowMonthKey),
    ),
    savedThisMonth: netSavedInMonth(movements, nowMonthKey),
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
    const { member } = await requireWalletAccess(walletId);

    const goalDb = await prisma.savingsGoal.findFirst({
      where: { id: goalId, walletId, deletedAt: null },
      select: GOAL_SELECT,
    });

    if (!goalDb) {
      return null;
    }

    const movementsDb = await prisma.transaction.findMany({
      where: { walletId, savingsGoalId: goalDb.id },
      orderBy: NEWEST_TRANSACTIONS_FIRST,
      select: {
        id: true,
        type: true,
        amount: true,
        date: true,
        createdBy: RECORD_AUTHOR_SELECT,
      },
    });

    const isShared = await isWalletShared(walletId);

    const movements = movementsDb.flatMap((movement): SavingsMovement[] => {
      const type = parseTransactionKind(movement.type);

      // Dotaz vrací jen pohyby cíle, podmínkou jen zúžíme typ pro TypeScript.
      if (!isSavingsMovementType(type)) {
        return [];
      }

      const rawDate = utcDateToDateOnly(movement.date);

      return [
        {
          id: movement.id,
          type,
          dateLabel: formatDayMonth(rawDate),
          amount: toNumber(movement.amount),
          rawDate,
          author: toRecordAuthor(movement.createdBy, isShared),
        },
      ];
    });
    const signedMovements = movements.map((item) => ({
      date: item.rawDate,
      amount: signedForGoal(item.type, item.amount),
    }));

    // Skupiny drží pořadí pohybů, nejnovější měsíc je proto první.
    const movementsByMonth = Map.groupBy(movements, (item): MonthKey =>
      item.rawDate.slice(0, 7),
    );

    const nowMonthKey = getCurrentMonthKey();

    return {
      ...summarizeGoal(goalDb, signedMovements, nowMonthKey),
      pinned: member.pinnedGoalId === goalDb.id,
      groups: Array.from(movementsByMonth, ([monthKey, items]) => ({
        id: monthKey,
        monthLabel: capitalizeFirstLetter(formatMonthYear(monthKey)),
        items,
      })),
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
