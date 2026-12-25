import { roundMoneyAmount } from "@/lib/amount";
import { compareCzech } from "@/lib/czech-sort";
import type { MonthKey } from "@/lib/month-period";

// Parametry adresy stránky Historie, např. `?rok=2025&porovnat=2024`.
export const HISTORY_YEAR_PARAM = "rok";
export const HISTORY_COMPARE_PARAM = "porovnat";

// Součet transakcí jednoho typu v měsíci, jak ho vrátí databáze.
export interface MonthTotalRow {
  month: MonthKey;
  type: string;
  amount: number;
}

export interface HistoryMonth {
  month: MonthKey;
  income: number;
  expenses: number;
  balance: number;

  // Čistě odloženo do spoření, vklady minus výběry.
  saved: number;
}

export interface YearSummary {
  income: number;
  expenses: number;
  balance: number;
  saved: number;

  // Kolik procent příjmů se čistě odložilo, bez příjmů `null`.
  savedShare: number | null;
}

export interface YearSelection {
  year: number;
  compareYear: number | null;
}

// Součet transakcí jednoho typu za rok, jak ho vrátí databáze.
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

export interface CategoryInfo {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface CategoryComparison extends CategoryInfo {
  amount: number;

  // Výdaj v porovnávaném roce, bez porovnání `null`.
  compareAmount: number | null;
  change: number | null;
}

/**
 * Vrátí dvanáct měsíců roku se součty. Měsíc bez transakcí dostane nuly,
 * aby v grafu nechyběl sloupec.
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
 * Sečte prvních `monthCount` měsíců roku. U porovnání s aktuálním rokem
 * tak srovnáváme jen uplynulé měsíce.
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
 * Vrátí, kolik měsíců roku už uplynulo včetně aktuálního: u minulého roku
 * 12, u aktuálního číslo měsíce, u budoucího 0.
 */
export function elapsedMonthsOfYear(
  year: number,
  currentMonth: MonthKey,
): number {
  const [currentYear, month] = currentMonth.split("-").map(Number);

  if (year < currentYear) {
    return 12;
  }

  return year === currentYear ? month : 0;
}

/**
 * Vrátí, kolik měsíců od ledna sčítáme. Při porovnání s aktuálním rokem
 * dostanou oba roky stejně měsíců (leden–listopad letos proti
 * lednu–listopadu loni), jinak by porovnání nedávalo smysl.
 */
export function comparableMonthCount(
  year: number,
  compareYear: number | null,
  currentMonth: MonthKey,
): number {
  const own = elapsedMonthsOfYear(year, currentMonth);

  return compareYear === null
    ? own
    : Math.min(own, elapsedMonthsOfYear(compareYear, currentMonth));
}

/**
 * Vrátí změnu proti porovnávané hodnotě v celých procentech.
 *
 * @returns `null`, když je porovnávaná hodnota 0 a procento nejde spočítat.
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

/**
 * Vrátí vybraný a porovnávaný rok z adresy.
 *
 * Nabízíme jen roky s daty a vždy aktuální rok. Výchozí je aktuální rok
 * bez porovnání, porovnání hned po otevření stránky mátlo. Neplatnou
 * hodnotu a stejný rok jako vybraný bereme jako bez porovnání.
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
  const requested = parseYear(rawCompare);

  return {
    year,
    compareYear: requested !== null && requested !== year ? requested : null,
  };
}

/**
 * Vrátí adresu Historie s vybraným a porovnávaným rokem. Porovnání se
 * stejným rokem nedává smysl, adresa ho pak vynechá.
 */
export function buildHistoryHref(
  walletId: string,
  year: number,
  compareYear: number | null,
): string {
  const params = new URLSearchParams({ [HISTORY_YEAR_PARAM]: String(year) });

  if (compareYear !== null && compareYear !== year) {
    params.set(HISTORY_COMPARE_PARAM, String(compareYear));
  }

  return `/${walletId}/historie?${params.toString()}`;
}

/**
 * Vrátí příjmy, výdaje a bilanci po letech od nejstaršího pro graf
 * Napříč lety. Rok jen se spořením vynecháme, v grafu by měl prázdné
 * sloupce.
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

/**
 * Porovná výdaje podle kategorií vybraného roku s porovnávaným rokem.
 *
 * Vrátí kategorie s výdajem aspoň v jednom z let, od největšího výdaje
 * ve vybraném roce. Při shodě rozhodne porovnávaný rok a pak název.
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
        compareCzech(a.name, b.name),
    );
}
