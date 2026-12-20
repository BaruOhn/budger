import { roundMoneyAmount } from "@/lib/amount";
import { formatCurrency } from "@/lib/formatters";
import type { DateOnlyString } from "@/lib/date-only";
import type { MonthKey } from "@/lib/history/period";

/*
 * Čerpání rozpočtu oproti rovnoměrnému tempu (rozhodnutí 18, detail
 * rozpočtu). Počítá se z transakcí, které rozpočet sleduje – vyřazené
 * transakce a kategorie mimo rozpočet už jsou vynechané.
 */

export interface BudgetPace {
  // Měsíc rozpočtu vůči dnešku: minulý, aktuální, nebo budoucí.
  period: "past" | "current" | "future";

  // Kolik by mělo být utraceno k dnešku (včetně) při rovnoměrném
  // čerpání limitu; jen v aktuálním měsíci, jinak null.
  plannedToDate: number | null;

  // Utraceno k dnešku minus plannedToDate (kladné = rychleji než plán).
  aheadOfPace: number | null;

  // Kolik zbývá utratit na každý zbývající den včetně dneška;
  // null mimo aktuální měsíc nebo při vyčerpaném limitu.
  perDayRemaining: number | null;
}

function daysInMonth(monthKey: MonthKey): number {
  const [year, month] = monthKey.split("-").map(Number);

  // Nultý den následujícího měsíce je poslední den tohoto.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Porovná čerpání s rovnoměrným tempem. `today` je dnešní datum
 * v časovém pásmu aplikace; transakce po něm (naplánované dopředu)
 * se do čerpání „k dnešku“ nepočítají.
 */
export function buildBudgetPace({
  monthKey,
  total,
  transactions,
  today,
}: {
  monthKey: MonthKey;
  total: number;
  transactions: readonly { date: DateOnlyString; amount: number }[];
  today: DateOnlyString;
}): BudgetPace {
  const todayMonth = today.slice(0, 7);

  if (todayMonth !== monthKey) {
    return {
      period: todayMonth > monthKey ? "past" : "future",
      plannedToDate: null,
      aheadOfPace: null,
      perDayRemaining: null,
    };
  }

  const dayCount = daysInMonth(monthKey);

  // Kolik dní měsíce už uplynulo (dnešek se počítá).
  const elapsedDays = Number(today.slice(8, 10));

  // Řetězce YYYY-MM-DD se dají porovnávat přímo.
  const spentToDate = roundMoneyAmount(
    transactions
      .filter(
        (transaction) =>
          transaction.date.slice(0, 7) === monthKey &&
          transaction.date <= today,
      )
      .reduce((sum, transaction) => sum + transaction.amount, 0),
  );

  const plannedToDate = roundMoneyAmount((total * elapsedDays) / dayCount);

  const remaining = roundMoneyAmount(total - spentToDate);

  return {
    period: "current",
    plannedToDate,
    aheadOfPace: roundMoneyAmount(spentToDate - plannedToDate),
    perDayRemaining:
      remaining > 0
        ? roundMoneyAmount(remaining / (dayCount - elapsedDays + 1))
        : null,
  };
}

/**
 * Věta o tempu na dlaždici rozpočtu: kolik jde v aktuálním měsíci
 * utratit na každý zbývající den. Mimo aktuální měsíc nebo při
 * vyčerpaném limitu `null` – stav pak ukazuje text „zbývá / překročeno“.
 */
export function describeDailyAllowance(pace: BudgetPace): string | null {
  if (pace.period !== "current" || pace.perDayRemaining === null) {
    return null;
  }

  return `Do konce měsíce můžeš utrácet ještě ${formatCurrency(pace.perDayRemaining)} za den.`;
}
