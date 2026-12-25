import type { Prisma } from "@prisma/client";

import { requireWalletAccess } from "@/lib/auth-utils";
import { toNumber } from "@/lib/decimal";
import {
  EARLIEST_HISTORY_YEAR,
  resolveHistoryPeriod,
  type MonthKey,
} from "@/lib/month-period";
import type { MonthTotals } from "@/lib/month-totals";
import { prisma } from "@/lib/prisma";

import {
  buildYearMonths,
  buildYearTotals,
  comparableMonthCount,
  compareCategoryExpenses,
  resolveYearSelection,
  summarizeYear,
  type CategoryComparison,
  type YearSummary,
  type YearTotals,
} from "./year-summary";

export interface HistoryPageData {
  // Roky s daty peněženky a vždy aktuální rok, od nejnovějšího.
  years: number[];
  year: number;
  compareYear: number | null;

  // Budoucí měsíce aktuálního roku graf vynechá.
  currentMonth: MonthKey;

  // Kolik měsíců od ledna sčítáme, u obou let stejně.
  comparedMonthCount: number;
  months: MonthTotals[];
  summary: YearSummary;
  compareMonths: MonthTotals[] | null;
  compareSummary: YearSummary | null;
  yearTotals: YearTotals[];
  categories: CategoryComparison[];
}

/**
 * Vrátí data stránky Historie: součty vybraného a porovnávaného roku po
 * měsících, vývoj napříč lety a výdaje podle kategorií.
 *
 * Sčítá databáze, do aplikace jde jen pár řádků za měsíc a typ.
 */
export async function getHistoryPageData(
  walletId: string,
  rawYear: unknown,
  rawCompare: unknown,
): Promise<HistoryPageData> {
  const { userId } = await requireWalletAccess(walletId);
  const currentMonth = resolveHistoryPeriod(undefined).key;
  const currentYear = Number(currentMonth.slice(0, 4));
  const yearRows = await prisma.$queryRaw<{ year: number }[]>`
    SELECT DISTINCT EXTRACT(YEAR FROM "date")::int AS "year"
    FROM "Transaction"
    WHERE "walletId" = ${walletId}
  `;
  const years = [
    ...new Set([currentYear, ...yearRows.map((row) => Number(row.year))]),
  ]
    .filter((year) => year >= EARLIEST_HISTORY_YEAR && year <= currentYear)
    .sort((a, b) => b - a);
  const { year, compareYear } = resolveYearSelection(
    years,
    rawYear,
    rawCompare,
    currentYear,
  );

  /*
   * První porovnání si zapamatujeme, tip na porovnání let se pak už
   * neukáže. Podmínka na prázdné datum zajistí, že ho zapíšeme jen jednou.
   */
  if (compareYear !== null) {
    await prisma.user.updateMany({
      where: { id: userId, yearComparisonUsedAt: null },
      data: { yearComparisonUsedAt: new Date() },
    });
  }

  const fromYear = Math.min(year, compareYear ?? year);
  const toYear = Math.max(year, compareYear ?? year);

  /*
   * Seskupit podle měsíce Prisma v `groupBy` neumí, proto SQL dotaz.
   * Načteme i roky mezi porovnávanými, řádků je málo.
   */
  const rows = await prisma.$queryRaw<
    { month: string; type: string; amount: Prisma.Decimal }[]
  >`
    SELECT to_char("date", 'YYYY-MM') AS "month", "type", SUM("amount") AS "amount"
    FROM "Transaction"
    WHERE "walletId" = ${walletId}
      AND "date" >= ${new Date(Date.UTC(fromYear, 0, 1))}
      AND "date" < ${new Date(Date.UTC(toYear + 1, 0, 1))}
    GROUP BY 1, 2
  `;
  const totals = rows.map((row) => ({
    month: row.month,
    type: row.type,
    amount: toNumber(row.amount),
  }));
  const comparedMonthCount = comparableMonthCount(
    year,
    compareYear,
    currentMonth,
  );
  const months = buildYearMonths(year, totals);
  const compareMonths =
    compareYear === null ? null : buildYearMonths(compareYear, totals);
  const [yearTotals, categories] = await Promise.all([
    getYearTotals(walletId),
    getCategoryComparison(walletId, year, compareYear, comparedMonthCount),
  ]);

  return {
    years,
    year,
    compareYear,
    currentMonth,
    comparedMonthCount,
    months,
    summary: summarizeYear(months, comparedMonthCount),
    compareMonths,
    compareSummary: compareMonths
      ? summarizeYear(compareMonths, comparedMonthCount)
      : null,
    yearTotals,
    categories,
  };
}

// Vrátí příjmy a výdaje po letech za celou dobu peněženky.
async function getYearTotals(walletId: string): Promise<YearTotals[]> {
  const rows = await prisma.$queryRaw<
    { year: number; type: string; amount: Prisma.Decimal }[]
  >`
    SELECT EXTRACT(YEAR FROM "date")::int AS "year", "type", SUM("amount") AS "amount"
    FROM "Transaction"
    WHERE "walletId" = ${walletId}
      AND "type" IN ('income', 'expense')
    GROUP BY 1, 2
  `;

  return buildYearTotals(
    rows.map((row) => ({
      year: Number(row.year),
      type: row.type,
      amount: toNumber(row.amount),
    })),
  );
}

// Vrátí výdaje podle kategorie za prvních `monthCount` měsíců roku.
async function getCategoryExpenses(
  walletId: string,
  year: number,
  monthCount: number,
): Promise<Map<string, number>> {
  const groups = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: {
      walletId,
      type: "expense",
      date: {
        gte: new Date(Date.UTC(year, 0, 1)),
        lt: new Date(Date.UTC(year, monthCount, 1)),
      },
    },
    _sum: { amount: true },
  });

  return new Map(
    groups.flatMap((group) =>
      group.categoryId
        ? [[group.categoryId, toNumber(group._sum.amount)] as const]
        : [],
    ),
  );
}

/*
 * Porovná výdaje podle kategorií za stejné měsíce obou let. Archivované
 * kategorie necháme, výdaje v nich v minulých letech zůstávají.
 */
async function getCategoryComparison(
  walletId: string,
  year: number,
  compareYear: number | null,
  monthCount: number,
): Promise<CategoryComparison[]> {
  if (monthCount === 0) {
    return [];
  }

  const [current, compare] = await Promise.all([
    getCategoryExpenses(walletId, year, monthCount),
    compareYear === null
      ? null
      : getCategoryExpenses(walletId, compareYear, monthCount),
  ]);
  const categoryIds = [
    ...new Set([...current.keys(), ...(compare?.keys() ?? [])]),
  ];
  const categories = await prisma.category.findMany({
    where: { walletId, id: { in: categoryIds } },
    select: { id: true, name: true, icon: true, color: true },
  });

  return compareCategoryExpenses(categories, current, compare);
}
