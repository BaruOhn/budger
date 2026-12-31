import { RESERVE_GOAL_NAME } from "@/features/savings/constants";
import { roundMoneyAmount } from "@/lib/amount";
import { formatCurrency } from "@/lib/formatters";
import { monthKeyToUtcStart, shiftMonthKey } from "@/lib/month-period";

import type { WalletTipFacts } from "./types";

/*
 * Tipy na míru počítáme z dat peněženky bez AI. Na kartě Tip se po dnech
 * střídají s běžnými tipy, přednost má jen gratulace.
 */

export interface PersonalTip {
  id: string;
  text: string;

  // Cesta relativní k peněžence, bez `/walletId`.
  link: { label: string; path: string } | null;

  // Akce karty, zatím jen odložit zbylé peníze do spoření.
  action?: { kind: "save"; amount: number };

  // Gratulace je tip dne celé své období, se zbytkem se nestřídá.
  alwaysFirst?: boolean;
}

// Gratulace za minulý měsíc má smysl jen v prvních dnech nového.
export const BUDGET_CONGRATS_LAST_DAY = 10;

// ČNB doporučuje úspory pro případ ztráty práce aspoň ve výši šesti platů.
export const RESERVE_SALARIES = 6;

// Průměrný příjem počítáme z nejvýš šesti posledních ukončených měsíců.
const INCOME_AVERAGE_MONTHS = 6;

export interface TipMonthRanges {
  // Začátky měsíců jako půlnoc UTC, stejně jako u rozpočtů.
  currentStart: Date;
  previousStart: Date;
  nextStart: Date;

  // Začátek okna pro průměrný příjem.
  incomeWindowStart: Date;
}

/**
 * Vrátí hranice měsíců podle dneška.
 *
 * @param today dnešek ve tvaru YYYY-MM-DD v časovém pásmu aplikace.
 */
export function tipMonthRanges(today: string): TipMonthRanges {
  const monthStart = (offset: number) =>
    monthKeyToUtcStart(shiftMonthKey(today.slice(0, 7), offset));

  return {
    currentStart: monthStart(0),
    previousStart: monthStart(-1),
    nextStart: monthStart(1),
    incomeWindowStart: monthStart(-INCOME_AVERAGE_MONTHS),
  };
}

/**
 * Zjistí, jestli je první transakce peněženky starší než rok, např.
 * 9. 12. 2026 to znamená transakci před 9. 12. 2025.
 *
 * @param today dnešek ve tvaru YYYY-MM-DD.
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
 * Vrátí průměrný měsíční příjem za ukončené měsíce v okně.
 *
 * Počítáme jen měsíce od první transakce, u nové peněženky by prázdné
 * měsíce průměr zkreslily.
 *
 * @returns `null` bez ukončeného měsíce nebo bez příjmů.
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
 * Vrátí gratulaci za nepřekročený rozpočet minulého měsíce. Platí
 * v prvních dnech měsíce, dokud v něm není vklad do spoření, a když něco
 * zbylo, nabídne to odložit.
 *
 * @returns `null`, když gratulace neplatí.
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
    // Píšeme „zůstal v limitu“, ne „jsi nepřekročil(a)“, rod uživatele neznáme.
    text: `Gratulace! Rozpočet „${budget.name}“ za minulý měsíc zůstal v limitu a zbylo z něj ${formatCurrency(leftover)}. Co je odložit do spoření nebo do rezervy?`,
    link: null,
    action: { kind: "save", amount: leftover },
    alwaysFirst: true,
  };
}

/**
 * Zjistí, jestli ukázat tip na rezervu na míru: příjem známe a ve
 * spoření ještě není doporučených šest platů.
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
 * Vrátí tipy na míru, které pro peněženku právě platí, v pořadí střídání.
 *
 * @param today dnešek ve tvaru YYYY-MM-DD v časovém pásmu aplikace.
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
        : // Postup podle ČNB, Peníze na útěku: Tvorba rozpočtu.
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
        : `Ve spoření zatím nic nemáš, začít můžeš třeba cílem ${RESERVE_GOAL_NAME}.`;

    tips.push({
      id: "personal-reserve",
      text: `Rezerva na nečekané výdaje by měla odpovídat jednomu platu, úspory pro případ ztráty práce šesti. Při tvém průměrném příjmu je to ${formatCurrency(income)} a ${formatCurrency(roundMoneyAmount(income * RESERVE_SALARIES))}. ${savingsSentence}`,
      link: { label: "Spoření", path: "sporeni" },
    });
  }

  return tips;
}
