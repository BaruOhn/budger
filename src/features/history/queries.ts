import type { Prisma } from "@prisma/client";

import { requireWalletAccess } from "@/lib/auth-utils";
import { toNumber } from "@/lib/decimal";
import { resolveHistoryPeriod } from "@/lib/history/period";
import { prisma } from "@/lib/prisma";

import {
  buildYearMonths,
  buildYearTotals,
  compareCategoryExpenses,
  comparableMonthCount,
  resolveYearSelection,
  summarizeYear,
  type HistoryMonth,
  type CategoryComparison,
  type YearTotals,
  type YearSummary,
} from "./year-summary";

export interface HistoryPageData {
  // Roky s daty peněženky (a aktuální), od nejnovějšího.
  years: number[];

  year: number;
  compareYear: number | null;

  // Aktuální měsíc YYYY-MM (budoucí měsíce aktuálního roku graf vynechá).
  currentMonth: string;

  /*
   * Kolik měsíců od ledna se v souhrnu sčítá – u aktuálního roku jen
   * uplynulé, a stejně tolik u porovnávaného roku.
   */
  comparedMonthCount: number;

  months: HistoryMonth[];
  summary: YearSummary;

  compareMonths: HistoryMonth[] | null;
  compareSummary: YearSummary | null;

  // Příjmy, výdaje a bilance po letech (graf Napříč lety, H3).
  yearTotals: YearTotals[];

  // Výdaje podle kategorií za srovnatelné měsíce obou let (H3).
  categories: CategoryComparison[];
}

/**
 * Data stránky Historie (FE-3, rozhodnutí 33): součty vybraného
 * a porovnávaného roku po měsících. Sčítá databáze (jeden dotaz se
 * seskupením podle měsíce a typu), do aplikace jde nejvýš 24 × 4 řádků.
 */
export async function getHistoryPageData(
  walletId: string,
  rawYear: unknown,
  rawCompare: unknown,
): Promise<HistoryPageData> {
  const { userId } = await requireWalletAccess(walletId);

  const currentMonth = resolveHistoryPeriod(undefined).key;
  const currentYear = Number(currentMonth.slice(0, 4));

  // Roky, ve kterých má peněženka nějakou transakci.
  const yearRows = await prisma.$queryRaw<{ year: number }[]>`
    SELECT DISTINCT EXTRACT(YEAR FROM "date")::int AS "year"
    FROM "Transaction"
    WHERE "walletId" = ${walletId}
  `;

  const years = [
    ...new Set([currentYear, ...yearRows.map((row) => Number(row.year))]),
  ]
    .filter((year) => year >= 2000 && year <= currentYear)
    .sort((a, b) => b - a);

  const { year, compareYear } = resolveYearSelection(
    years,
    rawYear,
    rawCompare,
    currentYear,
  );

  /*
   * První porovnání si zapamatuje (rozhodnutí 33): tip na porovnání
   * let se pak už neukáže. Podmínka na prázdné datum = zapíše se jednou.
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
   * Seskupení podle měsíce Prisma v groupBy neumí, proto SQL dotaz.
   * Hodnoty jdou jako parametry (${…} v $queryRaw), ne do textu dotazu.
   * Mezi porovnávanými roky se načtou i roky mezi nimi – řádků je málo.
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

/**
 * Příjmy a výdaje po letech za celou dobu peněženky (graf Napříč lety).
 * Sčítá databáze – jeden řádek za rok a typ.
 */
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

// Výdaje podle kategorie za prvních `monthCount` měsíců roku.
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

/**
 * Výdaje podle kategorií vybraného roku proti porovnávanému – za stejné
 * (srovnatelné) měsíce obou let. Kategorie i archivované (výdaje v nich
 * v minulých letech zůstávají).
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
      ? Promise.resolve(null)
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
