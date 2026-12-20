import {
  isWalletShared,
  RECORD_AUTHOR_SELECT,
  toRecordAuthor,
} from "@/lib/record-author";
import { prisma } from "@/lib/prisma";
import { roundMoneyAmount } from "@/lib/amount";
import { toNumber } from "@/lib/decimal";

import { requireWalletAccess } from "@/lib/auth-utils";

import { capitalizeFirstLetter } from "@/lib/formatters";

import { formatMonthKey } from "@/lib/charts/month-chart-format";

import {
  dateToDateOnlyInTimeZone,
  utcDateToDateOnly,
  type DateOnlyString,
} from "@/lib/date-only";

import { HISTORY_TIME_ZONE, type MonthKey } from "@/lib/history/period";

import {
  isSavingsMovementType,
  parseTransactionKind,
} from "@/lib/transaction-type";

import { isCategoryIconId } from "@/features/categories/category-icon-preset";
import { parseRecurrenceFrequency } from "@/features/recurring-transactions/recurrence";

import {
  awaitsCelebration,
  netSavedByGoal,
  netSavedInMonth,
} from "./goal-balance";

import { buildGoalForecast } from "./goal-forecast";

import { buildGoalHistory } from "./goal-history";

import type {
  SavingsContributionGroup,
  SavingsGoalDetailData,
  SavingsGoalListEntry,
  PendingGoalCelebration,
  SavingsPageData,
} from "./types";

// Vklad kladně, výběr záporně.
interface SignedMovement {
  date: DateOnlyString;
  amount: number;
}

interface GoalRow {
  id: string;
  name: string;
  icon: string;
  color: string;
  pinned: boolean;
  targetAmount: Parameters<typeof toNumber>[0];
  createdAt: Date;
  recurringDeposits: {
    id: string;
    amount: Parameters<typeof toNumber>[0];
    frequency: string;
    status: string;
  }[];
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
} as const;

function currentMonthKey(): MonthKey {
  return dateToDateOnlyInTimeZone(new Date(), HISTORY_TIME_ZONE).slice(0, 7);
}

/**
 * Naspořená částka a odhad splnění cíle – stejně pro seznam i detail.
 */
function summarizeGoal(
  goalDb: GoalRow,
  movements: readonly SignedMovement[],
  nowMonthKey: MonthKey,
): SavingsGoalListEntry {
  // Naspořeno = vklady − výběry (výběry jsou záporné).
  const currentAmount = roundMoneyAmount(
    movements.reduce((sum, movement) => sum + movement.amount, 0),
  );

  const targetAmount = toNumber(goalDb.targetAmount);

  // Cíl vznikl v měsíci založení, nebo dřív, má-li starší vklad.
  const createdMonthKey = dateToDateOnlyInTimeZone(
    goalDb.createdAt,
    HISTORY_TIME_ZONE,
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

      // Neznámá ikona (např. odebraná ze sady) se nahradí ikonou spoření.
      icon: isCategoryIconId(goalDb.icon) ? goalDb.icon : "savings",
      color: goalDb.color,
      pinned: goalDb.pinned,
      currentAmount,
      targetAmount,

      recurringDeposits: goalDb.recurringDeposits.map((deposit) => ({
        id: deposit.id,
        amount: toNumber(deposit.amount),
        frequency: parseRecurrenceFrequency(deposit.frequency),
        // Skončený plán se maže, v databázi je jen aktivní a pozastavený.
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
 * Cíle peněženky s naspořenou částkou a odhadem splnění pro stránku
 * Spoření (rozhodnutí 23: dlaždice cílů, výběr měsíce na ni nepůsobí)
 * a kolik se do nich odložilo v aktuálním měsíci (SAV-8).
 */
export async function getSavingsGoals(
  walletId: string,
): Promise<SavingsPageData> {
  await requireWalletAccess(walletId);

  return loadSavingsGoals(walletId);
}

/**
 * Načte cíle se součty a odhadem splnění bez kontroly přístupu – tu
 * musí udělat volající (stránka Spoření, kontext asistenta přes API).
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
   * Vklady a výběry jsou transakce s vyplněným cílem (rozhodnutí 2).
   * Odhad potřebuje data pohybů, proto se načtou celé (u spoření jich
   * bývá málo), ne jen součty.
   */
  const movementsDb = await prisma.transaction.findMany({
    where: { walletId, savingsGoalId: { in: goalsDb.map((goal) => goal.id) } },

    select: { savingsGoalId: true, type: true, amount: true, date: true },
  });

  const movementsByGoal = new Map<string, SignedMovement[]>();

  movementsDb.forEach((movement) => {
    const type = parseTransactionKind(movement.type);

    if (!movement.savingsGoalId || !isSavingsMovementType(type)) {
      return;
    }

    const amount = toNumber(movement.amount);

    const goalMovements = movementsByGoal.get(movement.savingsGoalId) ?? [];

    goalMovements.push({
      date: utcDateToDateOnly(movement.date),
      amount: type === "deposit" ? amount : -amount,
    });

    movementsByGoal.set(movement.savingsGoalId, goalMovements);
  });

  const nowMonthKey = currentMonthKey();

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
 * Detail cíle: všechny vklady a výběry po měsících (od nejnovějšího)
 * a odhad splnění. Cizí nebo neexistující cíl vrátí null.
 */
export async function getSavingsGoalDetail(
  walletId: string,
  goalId: string,
): Promise<SavingsGoalDetailData | null> {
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

  movementsDb.forEach((movement) => {
    const type = parseTransactionKind(movement.type);

    // Dotaz vrací jen pohyby cíle; kontrola zúží typy pro TypeScript.
    if (!isSavingsMovementType(type)) {
      return;
    }

    const amount = toNumber(movement.amount);

    const rawDate = utcDateToDateOnly(movement.date);

    const monthKey: MonthKey = rawDate.slice(0, 7);

    signedMovements.push({
      date: rawDate,
      amount: type === "deposit" ? amount : -amount,
    });

    // Pohyby jsou seřazené od nejnovějšího, skupina měsíce je vždy poslední.
    let group = groups.at(-1);

    if (group?.id !== monthKey) {
      group = {
        id: monthKey,
        monthLabel: capitalizeFirstLetter(
          formatMonthKey(monthKey, { month: "long", year: "numeric" }),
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
  });

  const nowMonthKey = currentMonthKey();

  return {
    ...summarizeGoal(goalDb, signedMovements, nowMonthKey),

    groups,

    history: buildGoalHistory({
      movements: signedMovements,
      currentMonthKey: nowMonthKey,
    }),
  };
}

/**
 * Splněné cíle peněženky, které čekají na gratulaci (SAV-9). Volá ji
 * layout peněženky, takže gratulace přijde na kterékoli stránce, ať se
 * cíl splnil jakkoli (vklad, import, pravidelný vklad, snížení cíle).
 * Přístup k peněžence ověřil layout.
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
