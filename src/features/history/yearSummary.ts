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

// Součet transakcí jednoho typu za rok (z dotazu do databáze).
export interface YearTotalRow {
  year: number;
  type: string;
  amount: number;
}

export interface YearTotals {
  year: number;
  income: number;
  expenses: number;
  balance: number;
}

/**
 * Příjmy, výdaje a bilance po letech od nejstaršího (graf Napříč lety).
 * Rok bez příjmů i výdajů (jen spoření) se vynechá.
 */
export function buildYearTotals(rows: readonly YearTotalRow[]): YearTotals[] {
  const years = [...new Set(rows.map((row) => row.year))].sort((a, b) => a - b);

  return years
    .map((year) => {
      const sum = (type: string) =>
        roundMoneyAmount(
          rows
            .filter((row) => row.year === year && row.type === type)
            .reduce((total, row) => total + row.amount, 0),
        );

      const income = sum("income");
      const expenses = sum("expense");

      return {
        year,
        income,
        expenses,
        balance: roundMoneyAmount(income - expenses),
      };
    })
    .filter((totals) => totals.income > 0 || totals.expenses > 0);
}

export interface CategoryInfo {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface CategoryComparison extends CategoryInfo {
  amount: number;

  // Výdaj v porovnávaném roce (bez porovnání null).
  compareAmount: number | null;
  change: number | null;
}

/**
 * Výdaje podle kategorií vybraného roku proti porovnávanému roku: každá
 * kategorie s výdajem aspoň v jednom z let, od největšího výdaje ve
 * vybraném roce (pak podle porovnávaného roku).
 */
export function compareCategoryExpenses(
  categories: readonly CategoryInfo[],
  current: ReadonlyMap<string, number>,
  compare: ReadonlyMap<string, number> | null,
): CategoryComparison[] {
  return categories
    .map((category) => {
      const amount = roundMoneyAmount(current.get(category.id) ?? 0);
      const compareAmount = compare
        ? roundMoneyAmount(compare.get(category.id) ?? 0)
        : null;

      return {
        ...category,
        amount,
        compareAmount,
        change:
          compareAmount === null ? null : percentChange(amount, compareAmount),
      };
    })
    .filter((item) => item.amount > 0 || (item.compareAmount ?? 0) > 0)
    .sort(
      (a, b) =>
        b.amount - a.amount ||
        (b.compareAmount ?? 0) - (a.compareAmount ?? 0) ||
        a.name.localeCompare(b.name, "cs"),
    );
}
