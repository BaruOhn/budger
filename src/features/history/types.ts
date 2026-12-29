import type { MonthKey } from "@/lib/month-period";
import type { MonthTotals } from "@/lib/month-totals";

import type {
  CategoryComparison,
  YearSummary,
  YearTotals,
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
