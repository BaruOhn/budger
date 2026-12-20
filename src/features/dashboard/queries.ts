import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { roundMoneyAmount } from "@/lib/amount";
import { toNumber } from "@/lib/decimal";

import { requireWalletAccess } from "@/lib/auth-utils";

import { netSavedAmount } from "@/features/savings/goal-balance";
import {
  isCategoryIconId,
  parseCategoryIconId,
} from "@/features/categories/category-icon-preset";
import { dateOnlyToUtcDate, dateToDateOnlyInTimeZone } from "@/lib/date-only";
import { HISTORY_TIME_ZONE } from "@/lib/history/period";
import { parseTransactionType } from "@/lib/transaction-type";

import { buildUpcomingPayments, type UpcomingPlan } from "./upcoming-payments";
import { sumWalletBalances } from "@/features/wallets/balance";

import { getVisibleDashboardCards } from "./dashboard-cards";
import { areFirstStepsDone, type FirstStepsState } from "./first-steps";
import { getDailyTips } from "@/features/tips/queries";
import {
  buildExpenseCategoryShares,
  type ExpenseCategoryShare,
} from "./expense-categories";
import {
  buildTrendMonths,
  getTrailingMonthKeys,
  getTrendEndMonth,
  monthKeyToUtcStart,
  shiftMonthKey,
  TREND_MAX_MONTHS,
  type TrendMonth,
} from "./trend";

import type { HistoryPeriod, MonthKey } from "@/lib/history/period";

import type { DashboardData } from "./types";

interface GetDashboardDataInput {
  walletId: string;

  period: Pick<
    HistoryPeriod,
    | "key"
    | "start"
    | "endExclusive"
    | "label"
    | "availableMonths"
    | "isCurrentMonth"
  >;
}

export async function getDashboardData({
  walletId,
  period,
}: GetDashboardDataInput): Promise<DashboardData> {
  // Peněženka i členství (se skrytými kartami) se načítá už při ověření přístupu.
  const { userId, wallet, member } = await requireWalletAccess(walletId);

  /*
   * Data skrytých karet se vůbec nenačítají.
   * Místo dotazu se do Promise.all předá rovnou prázdná hodnota.
   */
  const visibleCards = getVisibleDashboardCards(member.hiddenDashboardCards);

  const showSummary = visibleCards.includes("month-summary");
  const showBudget = visibleCards.includes("budget");
  const showSavingsGoal = visibleCards.includes("savings-goal");
  const showTrend = visibleCards.includes("trend");
  const showExpenseCategories = visibleCards.includes("expense-categories");
  const showUpcoming = visibleCards.includes("upcoming-payments");

  const todayDateOnly = dateToDateOnlyInTimeZone(new Date(), HISTORY_TIME_ZONE);

  const monthWhere = {
    walletId,

    date: { gte: period.start, lt: period.endExclusive },
  };

  /*
   * Součty počítá databáze (SUM podle typu), do aplikace se nepřenáší
   * jednotlivé transakce (BE-P5). Data skrytých karet se nenačítají.
   */
  const [
    monthTotals,
    walletTotals,
    activeBudget,
    latestGoal,
    trend,
    expenseCategories,
    upcomingPlans,
    dailyTips,
    firstStepsFound,
  ] = await Promise.all([
    showSummary
      ? prisma.transaction.groupBy({
          by: ["type"],
          where: monthWhere,
          _sum: { amount: true },
        })
      : [],

    /*
     * Zůstatek peněženky (volné peníze, bez spoření): u aktuálního
     * měsíce za celou dobu, u minulého ke konci toho měsíce (H4,
     * rozhodnutí 33 – měsíc v tehdejším kontextu).
     */
    showSummary
      ? prisma.transaction.groupBy({
          by: ["type"],
          where: period.isCurrentMonth
            ? { walletId }
            : { walletId, date: { lt: period.endExclusive } },
          _sum: { amount: true },
        })
      : [],

    /*
     * Rozpočet na Přehledu: připnutý rozpočet měsíce,
     * jinak první (nejstarší) rozpočet měsíce
     * (rozhodnutí 9 a 20).
     */
    showBudget
      ? prisma.budget.findFirst({
          where: {
            walletId,
            startDate: period.start,
            endDate: period.endExclusive,
          },

          include: {
            categoryLimits: {
              include: {
                /*
                 * Název potřebujeme i pro kategorie,
                 * které zatím nemají žádnou útratu.
                 */
                category: { select: { name: true, color: true, icon: true } },
              },
            },
          },

          orderBy: [{ pinned: "desc" }, { createdAt: "asc" }],
        })
      : null,

    /*
     * Spořicí cíl je globální.
     * Výběr měsíce jeho celkový stav neomezuje.
     * Připnutý cíl, jinak naposledy upravený (rozhodnutí 20).
     */
    showSavingsGoal
      ? prisma.savingsGoal.findFirst({
          where: { walletId, deletedAt: null },

          select: {
            id: true,
            name: true,
            icon: true,
            color: true,
            targetAmount: true,
          },

          orderBy: [
            { pinned: "desc" },
            { updatedAt: "desc" },
            { createdAt: "desc" },
          ],
        })
      : null,

    // Osa grafu končí aktuálním měsícem (první v nabídce měsíců).
    showTrend
      ? getTrendMonths(
          walletId,
          // U staršího měsíce graf končí jím (H4), jinak aktuálním měsícem.
          getTrendEndMonth(
            period.key,
            period.availableMonths[0]?.value ?? period.key,
          ),
        )
      : null,

    showExpenseCategories ? getExpenseCategoryShares(monthWhere) : null,

    // Aktivní pravidelné platby pro kartu Nadcházející platby.
    showUpcoming
      ? prisma.recurringTransaction.findMany({
          // I pravidelné vklady do spoření (SAV-6), cíl smazaný být nemůže.
          where: { walletId, status: "ACTIVE" },

          select: {
            id: true,
            name: true,
            amount: true,
            type: true,
            frequency: true,
            anchorDate: true,
            nextDate: true,
            endsAt: true,
            category: { select: { icon: true, color: true } },
            savingsGoal: { select: { name: true, icon: true, color: true } },
          },
        })
      : [],

    // Tipy na kartě Tip (NEW-1): podle toho, co peněženka používá.
    visibleCards.includes("tip")
      ? getDailyTips(walletId, todayDateOnly, userId)
      : null,

    /*
     * První kroky (UX2-6): má peněženka transakci, rozpočet, cíl
     * spoření a pravidelnou platbu? Stačí najít jeden záznam, nic se
     * nepočítá ani nepřenáší.
     */
    visibleCards.includes("first-steps")
      ? Promise.all([
          prisma.transaction.findFirst({
            where: { walletId },
            select: { id: true },
          }),
          prisma.budget.findFirst({
            where: { walletId },
            select: { id: true },
          }),
          prisma.savingsGoal.findFirst({
            where: { walletId, deletedAt: null },
            select: { id: true },
          }),
          prisma.recurringTransaction.findFirst({
            where: { walletId },
            select: { id: true },
          }),
        ])
      : null,
  ]);

  const firstStepsState: FirstStepsState | null = firstStepsFound
    ? {
        hasTransaction: firstStepsFound[0] !== null,
        hasBudget: firstStepsFound[1] !== null,
        hasSavingsGoal: firstStepsFound[2] !== null,
        hasRecurring: firstStepsFound[3] !== null,
      }
    : null;

  // Součty z groupBy jako { typ, částka } pro společné výpočty.
  const toTotals = (
    rows: { type: string; _sum: { amount: Prisma.Decimal | null } }[],
  ) =>
    rows.map((row) => ({
      walletId,
      type: row.type,
      amount: toNumber(row._sum.amount),
    }));

  const monthByType = new Map(
    toTotals(monthTotals).map((total) => [total.type, total.amount]),
  );

  const walletByType = new Map(
    toTotals(walletTotals).map((total) => [total.type, total.amount]),
  );

  const totalIncome = monthByType.get("income") ?? 0;
  const totalExpenses = monthByType.get("expense") ?? 0;

  const activeBudgetCategoryIds =
    activeBudget?.categoryLimits.map((limit) => limit.categoryId) ?? [];

  /*
   * Útrata rozpočtu podle kategorií: výdaje měsíce sledovaných
   * kategorií (rozpočet bez kategorií sleduje všechny, rozhodnutí 3)
   * bez transakcí vyřazených z tohoto rozpočtu – vše v databázi.
   */
  const [budgetSpentRows, goalTotals] = await Promise.all([
    activeBudget
      ? prisma.transaction.groupBy({
          by: ["categoryId"],
          where: {
            ...monthWhere,

            type: "expense",

            ...(activeBudgetCategoryIds.length > 0 && {
              categoryId: { in: activeBudgetCategoryIds },
            }),

            budgetExclusions: { none: { budgetId: activeBudget.id } },
          },
          _sum: { amount: true },
        })
      : [],

    // Naspořeno = vklady − výběry cíle.
    latestGoal
      ? prisma.transaction.groupBy({
          by: ["type"],
          where: { savingsGoalId: latestGoal.id },
          _sum: { amount: true },
        })
      : [],
  ]);

  const budgetSpentByCategory = new Map<string, number>();

  for (const row of budgetSpentRows) {
    if (row.categoryId !== null) {
      budgetSpentByCategory.set(row.categoryId, toNumber(row._sum.amount));
    }
  }

  const activeBudgetSpent = [...budgetSpentByCategory.values()].reduce(
    (sum, amount) => sum + amount,
    0,
  );

  /*
   * Kategorie vycházejí přímo z limitů aktivního rozpočtu.
   * Zobrazí se i kategorie s nulovým čerpáním a naopak se
   * nezobrazí kategorie, které do rozpočtu nepatří.
   */
  const budget = activeBudget
    ? {
        id: activeBudget.id,
        name: activeBudget.name,
        color: activeBudget.color,
        spentAmount: roundMoneyAmount(activeBudgetSpent),
        totalAmount: toNumber(activeBudget.totalAmount),

        categories: activeBudget.categoryLimits
          .map((limit) => {
            const limitAmount = toNumber(limit.amount);

            const spentAmount = roundMoneyAmount(
              budgetSpentByCategory.get(limit.categoryId) ?? 0,
            );

            const rawProgress =
              limitAmount > 0
                ? (spentAmount / limitAmount) * 100
                : spentAmount > 0
                  ? 100
                  : 0;

            return {
              id: limit.categoryId,
              name: limit.category.name,
              color: limit.category.color,
              icon: limit.category.icon,
              spentAmount,
              limitAmount,
              progressPercent: Math.min(rawProgress, 100),
            };
          })
          .sort((a, b) => b.spentAmount - a.spentAmount)
          .slice(0, 5),
      }
    : null;

  const savingsGoal = latestGoal
    ? {
        id: latestGoal.id,
        name: latestGoal.name,
        // Neznámá ikona se nahradí ikonou spoření (jako na stránce Spoření).
        icon: isCategoryIconId(latestGoal.icon) ? latestGoal.icon : "savings",
        color: latestGoal.color,
        savedAmount: netSavedAmount(toTotals(goalTotals)),
        targetAmount: toNumber(latestGoal.targetAmount),
      }
    : null;

  return {
    monthLabel: period.label,

    visibleCards,

    trend,

    expenseCategories,

    summary: showSummary
      ? {
          // Součty v JavaScriptu se zaokrouhlují na haléře (0,1 + 0,2 ≠ 0,3).
          income: roundMoneyAmount(totalIncome),
          expenses: roundMoneyAmount(totalExpenses),
          // Bilance je příjmy − výdaje; odložené peníze se ukazují zvlášť.
          balance: roundMoneyAmount(totalIncome - totalExpenses),
          walletBalance:
            sumWalletBalances(
              toTotals(walletTotals),
              new Map([[walletId, toNumber(wallet.openingBalance)]]),
            ).get(walletId) ?? 0,

          walletTotals: {
            openingBalance: toNumber(wallet.openingBalance),
            income: walletByType.get("income") ?? 0,
            expenses: walletByType.get("expense") ?? 0,
          },

          /*
           * Ve spoření za celou dobu: ze stejných součtů jako zůstatek.
           * Smazané cíle se vybírají do nuly, takže nic nepřidají.
           */
          savingsTotal: netSavedAmount(toTotals(walletTotals)),

          // U minulého měsíce „k 31. 5. 2025“, u aktuálního bez data.
          balanceAsOf: period.isCurrentMonth
            ? null
            : new Intl.DateTimeFormat("cs-CZ", {
                day: "numeric",
                month: "numeric",
                year: "numeric",
                timeZone: "UTC",
              }).format(new Date(period.endExclusive.getTime() - 86_400_000)),
        }
      : null,

    budget,

    savingsGoal,

    upcomingPayments: showUpcoming
      ? buildUpcomingPayments(
          upcomingPlans.flatMap((plan): UpcomingPlan[] => {
            // Pravidelný vklad: jméno, ikona a barva cíle (SAV-6).
            if (plan.savingsGoal) {
              return [
                {
                  id: plan.id,
                  name: `Vklad do: ${plan.savingsGoal.name}`,
                  amount: toNumber(plan.amount),
                  type: "deposit",
                  frequency: plan.frequency,
                  anchorDate: plan.anchorDate,
                  nextDate: plan.nextDate,
                  endsAt: plan.endsAt,
                  categoryIcon: isCategoryIconId(plan.savingsGoal.icon)
                    ? plan.savingsGoal.icon
                    : "savings",
                  categoryColor: plan.savingsGoal.color,
                },
              ];
            }

            // Příjem a výdaj mají kategorii vždy (CHECK); podmínka je pro TypeScript.
            if (!plan.category) {
              return [];
            }

            const type = parseTransactionType(plan.type);

            return [
              {
                id: plan.id,
                name: plan.name,
                amount: toNumber(plan.amount),
                type,
                frequency: plan.frequency,
                anchorDate: plan.anchorDate,
                nextDate: plan.nextDate,
                endsAt: plan.endsAt,
                categoryIcon: parseCategoryIconId(plan.category.icon, type),
                categoryColor: plan.category.color,
              },
            ];
          }),
          dateOnlyToUtcDate(todayDateOnly),
        )
      : null,

    today: todayDateOnly,

    tips: dailyTips,

    // Po splnění všech kroků karta zmizí sama.
    firstSteps:
      firstStepsState && !areFirstStepsDone(firstStepsState)
        ? firstStepsState
        : null,
  };
}

/**
 * Příjmy a výdaje po měsících pro graf vývoje (rozhodnutí 18),
 * 12 měsíců končících aktuálním měsícem bez ohledu na vybraný
 * měsíc (osa se při výběru měsíce nemění, jen zvýraznění).
 * Přepnutí na 6 měsíců už jen vybere část
 * v prohlížeči, takže se nemusí znovu načítat.
 *
 * Seskupení podle měsíce Prisma v groupBy neumí, proto SQL dotaz.
 * Hodnoty se předávají jako parametry (${…} v $queryRaw), ne
 * vložením do textu dotazu, takže nehrozí SQL injection.
 */
async function getTrendMonths(
  walletId: string,
  endMonth: MonthKey,
): Promise<TrendMonth[]> {
  const monthKeys = getTrailingMonthKeys(endMonth, TREND_MAX_MONTHS);

  const rows = await prisma.$queryRaw<
    { month: string; type: string; amount: Prisma.Decimal }[]
  >`
    SELECT to_char("date", 'YYYY-MM') AS "month", "type", SUM("amount") AS "amount"
    FROM "Transaction"
    WHERE "walletId" = ${walletId}
      AND "date" >= ${monthKeyToUtcStart(monthKeys[0])}
      AND "date" < ${monthKeyToUtcStart(shiftMonthKey(endMonth, 1))}
      AND "type" IN ('income', 'expense')
    GROUP BY 1, 2
  `;

  return buildTrendMonths(
    monthKeys,
    rows.map((row) => ({
      month: row.month,
      type: row.type,
      amount: toNumber(row.amount),
    })),
  );
}

/**
 * Útrata vybraného měsíce podle kategorií pro kartu „Výdaje podle
 * kategorií“. Sčítá databáze; názvy a barvy se načtou jen pro
 * kategorie, které v měsíci mají výdaj.
 */
async function getExpenseCategoryShares(monthWhere: {
  walletId: string;
  date: { gte: Date; lt: Date };
}): Promise<ExpenseCategoryShare[]> {
  const totals = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: { ...monthWhere, type: "expense" },
    _sum: { amount: true },
  });

  const categoryIds = totals.flatMap((total) =>
    total.categoryId ? [total.categoryId] : [],
  );

  const categories =
    categoryIds.length > 0
      ? await prisma.category.findMany({
          where: { id: { in: categoryIds } },
          select: { id: true, name: true, color: true, icon: true },
        })
      : [];

  return buildExpenseCategoryShares(
    totals.flatMap((total) =>
      total.categoryId
        ? [
            {
              categoryId: total.categoryId,
              amount: toNumber(total._sum.amount),
            },
          ]
        : [],
    ),
    categories,
  );
}
