import { roundMoneyAmount } from "@/lib/amount";
import type { DateOnlyString } from "@/lib/date-only";
import { formatCurrency } from "@/lib/formatters";
import type { MonthKey } from "@/lib/month-period";

export interface BudgetPace {
  // Měsíc rozpočtu vůči dnešku: minulý, aktuální, nebo budoucí.
  period: "past" | "current" | "future";

  /*
   * Kolik by mělo být utraceno k dnešku včetně při rovnoměrném čerpání.
   * Mimo aktuální měsíc `null`, stejně jako u dalších dvou údajů.
   */
  plannedToDate: number | null;

  // Utraceno k dnešku minus `plannedToDate`, kladné znamená rychleji než plán.
  aheadOfPace: number | null;

  // Kolik zbývá na každý zbývající den včetně dneška, při vyčerpání `null`.
  perDayRemaining: number | null;
}

function daysInMonth(monthKey: MonthKey): number {
  const [year, month] = monthKey.split("-").map(Number);

  // Nultý den následujícího měsíce je poslední den tohoto.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Porovná čerpání rozpočtu s rovnoměrným tempem. Předané transakce už
 * musí být jen ty, které rozpočet sleduje.
 *
 * `today` je dnešek v časovém pásmu aplikace. Transakce zapsané dopředu
 * do čerpání „k dnešku“ nepočítáme.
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
  // Uplynulé dny měsíce včetně dneška.
  const elapsedDays = Number(today.slice(8, 10));
  // Data ve tvaru YYYY-MM-DD porovnáváme přímo jako text.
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
 * Vrátí větu o tempu na kartě rozpočtu: kolik jde v aktuálním měsíci
 * utratit na každý zbývající den.
 *
 * @returns `null` mimo aktuální měsíc nebo při vyčerpaném limitu, stav
 *   pak ukazuje text „zbývá / překročeno“.
 */
export function describeDailyAllowance(pace: BudgetPace): string | null {
  if (pace.period !== "current" || pace.perDayRemaining === null) {
    return null;
  }

  return `Do konce měsíce můžeš utrácet ještě ${formatCurrency(pace.perDayRemaining)} za den.`;
}
