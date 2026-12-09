import type { Prisma } from "@prisma/client";

import { requireWalletAccess } from "@/lib/auth-utils";
import { toNumber } from "@/lib/decimal";
import { resolveHistoryPeriod } from "@/lib/history/period";
import { prisma } from "@/lib/prisma";

import {
  buildYearMonths,
  comparableMonthCount,
  resolveYearSelection,
  summarizeYear,
  type HistoryMonth,
  type YearSummary,
} from "./yearSummary";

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
  await requireWalletAccess(walletId);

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
  };
}
