import { roundMoneyAmount } from "@/lib/amount";
import { formatCurrency } from "@/lib/formatters";

import type { WalletTipFacts } from "./types";

/*
 * Tipy na míru spočítané z dat peněženky (NEW-1 T2, rozhodnutí 29),
 * bez AI. Na kartě Tip mají přednost před běžnými tipy: tip dne je
 * tip na míru, dokud nějaký platí. Čisté funkce, testovatelné.
 */

export interface PersonalTip {
  id: string;
  text: string;

  // Cesta relativní k peněžence.
  link: { label: string; path: string } | null;

  // Akce v kartě (T3): odložit zbylé peníze do spoření.
  action?: { kind: "save"; amount: number };

  // Tip dne bez střídání s ostatními tipy na míru (gratulace).
  alwaysFirst?: boolean;
}

// Gratulace za rozpočet minulého měsíce jen v prvních dnech měsíce.
export const BUDGET_CONGRATS_LAST_DAY = 10;

// ČNB: úspory pro případ ztráty práce alespoň ve výši šesti platů.
export const RESERVE_SALARIES = 6;

// Průměrný příjem se počítá z posledních nejvýš 6 ukončených měsíců.
export const INCOME_AVERAGE_MONTHS = 6;

export interface TipMonthRanges {
  // Začátek aktuálního a minulého měsíce (00:00 UTC, jako u rozpočtů).
  currentStart: Date;
  previousStart: Date;
  nextStart: Date;

  // Začátek okna pro průměrný příjem.
  incomeWindowStart: Date;
}

/**
 * Hranice měsíců podle dnešního data (YYYY-MM-DD v časovém pásmu
 * aplikace). Rozpočty mají v databázi začátek a konec měsíce v UTC.
 */
export function tipMonthRanges(today: string): TipMonthRanges {
  const [year, month] = today.split("-").map(Number);

  const monthStart = (offset: number) =>
    new Date(Date.UTC(year, month - 1 + offset, 1));

  return {
    currentStart: monthStart(0),
    previousStart: monthStart(-1),
    nextStart: monthStart(1),
    incomeWindowStart: monthStart(-INCOME_AVERAGE_MONTHS),
  };
}

/**
 * Je první transakce peněženky starší než rok (tip na porovnání let)?
 * Rok zpět od dneška: 9. 12. 2026 → transakce před 9. 12. 2025.
 *
 * @param today dnešní datum YYYY-MM-DD
 */
export function isOlderThanYear(
  firstTransactionDate: Date | null,
  today: string,
): boolean {
  if (!firstTransactionDate) {
    return false;
  }

  const [year, month, day] = today.split("-").map(Number);

  return firstTransactionDate < new Date(Date.UTC(year - 1, month - 1, day));
}

/**
 * Průměrný měsíční příjem za ukončené měsíce v okně. Počítají se jen
 * měsíce od první transakce peněženky – u nové peněženky by prázdné
 * měsíce průměr zkreslily. Bez ukončeného měsíce nebo bez příjmů
 * vrátí null (tip na rezervu se pak nespočítá).
 */
export function averageMonthlyIncome({
  incomeTotal,
  firstTransactionDate,
  ranges,
}: {
  // Součet příjmů od začátku okna do konce minulého měsíce.
  incomeTotal: number;
  firstTransactionDate: Date | null;
  ranges: TipMonthRanges;
}): number | null {
  if (!firstTransactionDate || incomeTotal <= 0) {
    return null;
  }

  const firstMonthStart = new Date(
    Date.UTC(
      firstTransactionDate.getUTCFullYear(),
      firstTransactionDate.getUTCMonth(),
      1,
    ),
  );

  const from =
    firstMonthStart > ranges.incomeWindowStart
      ? firstMonthStart
      : ranges.incomeWindowStart;

  const months =
    (ranges.currentStart.getUTCFullYear() - from.getUTCFullYear()) * 12 +
    (ranges.currentStart.getUTCMonth() - from.getUTCMonth());

  if (months <= 0) {
    return null;
  }

  return roundMoneyAmount(incomeTotal / months);
}

/**
 * Gratulace za nepřekročený rozpočet minulého měsíce (T3, rozhodnutí
 * 29): v prvních 10 dnech měsíce, dokud v něm není vklad do spoření.
 * Když něco zbylo, nabídne to odložit do spoření.
 */
export function buildBudgetCongratsTip(
  facts: WalletTipFacts,
  today: string,
): PersonalTip | null {
  const budget = facts.previousBudget;

  const dayOfMonth = Number(today.slice(8, 10));

  if (
    !budget ||
    budget.spentAmount > budget.totalAmount ||
    facts.hasDepositThisMonth ||
    dayOfMonth > BUDGET_CONGRATS_LAST_DAY
  ) {
    return null;
  }

  const leftover = roundMoneyAmount(budget.totalAmount - budget.spentAmount);

  if (leftover <= 0) {
    return {
      id: "personal-budget-congrats",
      text: `Rozpočet „${budget.name}“ za minulý měsíc vyšel přesně do koruny. Skvělá práce!`,
      link: null,
      alwaysFirst: true,
    };
  }

  return {
    id: "personal-budget-congrats",
    // Neutrální tvar („zůstal v limitu“), ne „jsi nepřekročil(a)“.
    text: `Gratulace! Rozpočet „${budget.name}“ za minulý měsíc zůstal v limitu a zbylo z něj ${formatCurrency(leftover)}. Co je odložit do spoření nebo do rezervy?`,
    link: null,
    action: { kind: "save", amount: leftover },
    alwaysFirst: true,
  };
}

/**
 * Tip na rezervu na míru má smysl, když známe příjem a ve spoření
 * ještě není doporučených šest platů.
 */
export function shouldShowPersonalReserveTip(facts: WalletTipFacts): boolean {
  const income = facts.averageMonthlyIncome;

  return (
    income !== null &&
    income > 0 &&
    facts.savingsTotal < income * RESERVE_SALARIES
  );
}

/**
 * Tipy na míru, které pro peněženku právě platí (v pořadí, ve kterém
 * se střídají).
 *
 * @param today dnešní datum YYYY-MM-DD v časovém pásmu aplikace
 */
export function buildPersonalTips(
  facts: WalletTipFacts,
  today: string,
): PersonalTip[] {
  const tips: PersonalTip[] = [];

  const congrats = buildBudgetCongratsTip(facts, today);

  if (congrats) {
    tips.push(congrats);
  }

  if (!facts.hasBudgetThisMonth) {
    tips.push(
      facts.hasBudgetPreviousMonth
        ? {
            id: "personal-budget-transfer",
            text: "Na tento měsíc ještě nemáš rozpočet. Ten z minulého měsíce převedeš na stránce Rozpočty tlačítkem Převést, i s limity kategorií.",
            link: { label: "Rozpočty", path: "rozpocty" },
          }
        : // Postup podle ČNB – Peníze na útěku: Tvorba rozpočtu.
          {
            id: "personal-budget-create",
            text: "Na tento měsíc ještě nemáš rozpočet. Začni pravidelnými výdaji (nájem, energie), přidej proměnlivé (jídlo, doprava) a zbytek rozděl na větší plánované nákupy a rezervu.",
            link: { label: "Vytvořit rozpočet", path: "rozpocty" },
          },
    );
  }

  if (shouldShowPersonalReserveTip(facts) && facts.averageMonthlyIncome) {
    const income = facts.averageMonthlyIncome;

    const savingsSentence =
      facts.savingsTotal > 0
        ? `Ve spoření teď máš ${formatCurrency(facts.savingsTotal)}.`
        : "Zatím nemáš nic ve spoření – začni třeba cílem Finanční rezerva.";

    tips.push({
      id: "personal-reserve",
      text: `Rezerva na nečekané výdaje by měla odpovídat jednomu platu, úspory pro případ ztráty práce šesti. Při tvém průměrném příjmu ${formatCurrency(income)} je to ${formatCurrency(income)} a ${formatCurrency(roundMoneyAmount(income * RESERVE_SALARIES))}. ${savingsSentence}`,
      link: { label: "Spoření", path: "sporeni" },
    });
  }

  return tips;
}
