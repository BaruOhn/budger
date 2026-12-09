import { roundMoneyAmount } from "@/lib/amount";

/*
 * Stránka Historie (FE-3, rozhodnutí 33): součty po měsících a po roce
 * a porovnání dvou let. Čisté funkce bez databáze, testovatelné.
 */

// Součet transakcí jednoho typu v měsíci (z dotazu do databáze).
export interface MonthTotalRow {
  // Měsíc YYYY-MM.
  month: string;
  type: string;
  amount: number;
}

export interface HistoryMonth {
  // Měsíc YYYY-MM.
  month: string;
  income: number;
  expenses: number;
  balance: number;

  // Čistě odloženo do spoření: vklady − výběry.
  saved: number;
}

export interface YearSummary {
  income: number;
  expenses: number;
  balance: number;
  saved: number;

  // Kolik procent příjmů se čistě odložilo do spoření (bez příjmů null).
  savedShare: number | null;
}

/**
 * Dvanáct měsíců roku (leden–prosinec) se součty; měsíc bez transakcí
 * má nuly.
 */
export function buildYearMonths(
  year: number,
  rows: readonly MonthTotalRow[],
): HistoryMonth[] {
  return Array.from({ length: 12 }, (_, index) => {
    const month = `${year}-${String(index + 1).padStart(2, "0")}`;

    const sum = (type: string) =>
      roundMoneyAmount(
        rows
          .filter((row) => row.month === month && row.type === type)
          .reduce((total, row) => total + row.amount, 0),
      );

    const income = sum("income");
    const expenses = sum("expense");

    return {
      month,
      income,
      expenses,
      balance: roundMoneyAmount(income - expenses),
      saved: roundMoneyAmount(sum("deposit") - sum("withdrawal")),
    };
  });
}

/**
 * Souhrn prvních `monthCount` měsíců roku (u porovnání aktuálního roku
 * jen uplynulé měsíce, aby se srovnávalo srovnatelné).
 */
export function summarizeYear(
  months: readonly HistoryMonth[],
  monthCount = months.length,
): YearSummary {
  const counted = months.slice(0, monthCount);

  const total = (pick: (month: HistoryMonth) => number) =>
    roundMoneyAmount(counted.reduce((sum, month) => sum + pick(month), 0));

  const income = total((month) => month.income);
  const expenses = total((month) => month.expenses);
  const saved = total((month) => month.saved);

  return {
    income,
    expenses,
    balance: roundMoneyAmount(income - expenses),
    saved,
    savedShare: income > 0 ? (saved / income) * 100 : null,
  };
}

/**
 * Kolik měsíců roku už uplynulo (včetně aktuálního): u minulého roku 12,
 * u aktuálního číslo aktuálního měsíce.
 */
export function elapsedMonthsOfYear(
  year: number,
  currentMonth: string,
): number {
  const [currentYear, month] = currentMonth.split("-").map(Number);

  if (year < currentYear) {
    return 12;
  }

  return year === currentYear ? month : 0;
}

/**
 * Kolik měsíců se při porovnání dvou let sčítá: u aktuálního roku jen
 * uplynulé měsíce, a stejně tolik i u druhého roku (leden–listopad
 * letos proti lednu–listopadu loni). Bez porovnání celý vybraný rok
 * (do aktuálního měsíce).
 */
export function comparableMonthCount(
  year: number,
  compareYear: number | null,
  currentMonth: string,
): number {
  const own = elapsedMonthsOfYear(year, currentMonth);

  return compareYear === null
    ? own
    : Math.min(own, elapsedMonthsOfYear(compareYear, currentMonth));
}

/**
 * Změna v procentech proti porovnávané hodnotě (zaokrouhlená na celá
 * procenta). Bez porovnávané hodnoty (0) se procento nedá spočítat.
 */
export function percentChange(
  current: number,
  previous: number,
): number | null {
  if (previous === 0) {
    return null;
  }

  return Math.round(((current - previous) / Math.abs(previous)) * 100);
}

// Parametry adresy stránky Historie: ?rok=2025&porovnat=2024 (nebo „ne“).
export const HISTORY_YEAR_PARAM = "rok";
export const HISTORY_COMPARE_PARAM = "porovnat";
export const NO_COMPARE_VALUE = "ne";

export interface YearSelection {
  year: number;
  compareYear: number | null;
}

/**
 * Vybraný a porovnávaný rok z adresy. Nabízejí se jen roky s daty
 * (a vždy aktuální rok). Výchozí je aktuální rok a předchozí rok, když
 * pro něj data jsou (rozhodnutí 33: letos vs. loňsko). Neplatná hodnota
 * vede na výchozí; „ne“ porovnání vypne.
 */
export function resolveYearSelection(
  years: readonly number[],
  rawYear: unknown,
  rawCompare: unknown,
  currentYear: number,
): YearSelection {
  const parseYear = (value: unknown) => {
    const year = typeof value === "string" ? Number(value) : NaN;

    return Number.isInteger(year) && years.includes(year) ? year : null;
  };

  const year = parseYear(rawYear) ?? currentYear;

  if (rawCompare === NO_COMPARE_VALUE) {
    return { year, compareYear: null };
  }

  const requested = parseYear(rawCompare);

  if (requested !== null && requested !== year) {
    return { year, compareYear: requested };
  }

  // Výchozí: nejbližší jiný rok s daty, při shodě starší (tedy loňský).
  const fallback =
    years
      .filter((candidate) => candidate !== year)
      .sort((a, b) => Math.abs(a - year) - Math.abs(b - year) || a - b)[0] ??
    null;

  return { year, compareYear: fallback };
}
