import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { roundMoneyAmount } from "@/lib/amount";
import { toNumber, withNumberAmounts } from "@/lib/decimal";
/*
 * Tyto dotazy volají jen API routy asistenta, proto používají API
 * varianty kontrol přístupu (při chybě vyhodí ApiError s HTTP stavem).
 */
import { requireApiUserId, requireApiWalletAccess } from "@/lib/api-route";
import { utcDateToDateOnly } from "@/lib/dateOnly";
import { resolveHistoryPeriod } from "@/lib/history/period";
import { hasCategory, type TransactionType } from "@/lib/transaction-type";

import { calculateBudgetSpentAmount } from "@/features/budgets/budgetSpending";

import {
  netSavedAmount,
  netSavedByGoal,
} from "@/features/savings/goal-balance";

import { sumWalletBalances } from "@/features/wallets/balance";

import type {
  AssistantCategoryExpense,
  AssistantConversationDetail,
  AssistantConversationListItem,
  AssistantWalletContext,
} from "./types";
import {
  LAST_MESSAGE_PREVIEW_INCLUDE,
  mapAssistantMessage,
  mapConversationListItem,
} from "./utils";

const LARGEST_EXPENSES_COUNT = 8;

function sumOfType(
  rows: { type: string; _sum: { amount: Prisma.Decimal | null } }[],
  type: TransactionType,
): number {
  return toNumber(rows.find((row) => row.type === type)?._sum.amount);
}

// Odloženo za období: vklady minus výběry ze spoření.
function savedOfTotals(
  rows: { type: string; _sum: { amount: Prisma.Decimal | null } }[],
): number {
  return netSavedAmount(
    rows.map((row) => ({ type: row.type, amount: toNumber(row._sum.amount) })),
  );
}

/**
 * Sestaví kontext peněženky pro AI asistenta.
 *
 * Ověří přístup k peněžence (401/404), proto ji API routa volá jako první.
 *
 * - Měsíc a rok se určují v časovém pásmu Europe/Prague, stejně jako
 *   na ostatních stránkách aplikace.
 * - Součty počítá databáze; z transakcí se načítají jen výdaje
 *   aktuálního měsíce (rozpočty, kategorie, největší výdaje).
 * - Rozpočty jsou rozpočty aktuálního měsíce a jejich čerpání se počítá
 *   stejnou funkcí jako na stránce rozpočtů (kategorie i výjimky).
 */
export async function getAssistantWalletContext(
  walletId: string,
): Promise<AssistantWalletContext> {
  const { wallet } = await requireApiWalletAccess(walletId);

  const month = resolveHistoryPeriod(undefined);

  const year = month.start.getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const nextYearStart = new Date(Date.UTC(year + 1, 0, 1));

  const monthDate = { gte: month.start, lt: month.endExclusive };

  const [
    monthTotals,
    yearTotals,
    allTimeTotals,
    monthExpenseRows,
    budgets,
    savingsGoals,
    savingsTotals,
    recurringTransactions,
  ] = await Promise.all([
    prisma.transaction.groupBy({
      by: ["type"],
      where: { walletId, date: monthDate },
      _sum: { amount: true },
    }),

    prisma.transaction.groupBy({
      by: ["type"],
      where: { walletId, date: { gte: yearStart, lt: nextYearStart } },
      _sum: { amount: true },
    }),

    // Za celou dobu: volné peníze a peníze ve spoření (SAV-5).
    prisma.transaction.groupBy({
      by: ["type"],
      where: { walletId },
      _sum: { amount: true },
    }),

    prisma.transaction.findMany({
      where: { walletId, type: "expense", date: monthDate },
      orderBy: { amount: "desc" },
      select: {
        amount: true,
        note: true,
        date: true,
        categoryId: true,
        category: { select: { name: true } },
        budgetExclusions: { select: { budgetId: true } },
      },
    }),

    prisma.budget.findMany({
      where: { walletId, startDate: month.start, endDate: month.endExclusive },
      include: {
        categoryLimits: { include: { category: { select: { name: true } } } },
      },
      orderBy: [{ lastActivityAt: "desc" }, { createdAt: "desc" }],
    }),

    prisma.savingsGoal.findMany({
      where: { walletId, deletedAt: null },
      select: { id: true, name: true, targetAmount: true },
      orderBy: { createdAt: "desc" },
    }),

    // Vklady a výběry jsou transakce s vyplněným cílem.
    prisma.transaction.groupBy({
      by: ["savingsGoalId", "type"],
      where: { walletId, savingsGoalId: { not: null } },
      _sum: { amount: true },
    }),

    prisma.recurringTransaction.findMany({
      // Skončené plány se mažou, v databázi jsou jen aktivní a pozastavené.
      // I pravidelné vklady do spoření (SAV-6), v kontextu jsou zvlášť.
      where: { walletId },
      select: {
        name: true,
        amount: true,
        type: true,
        frequency: true,
        status: true,
        nextDate: true,
        categoryId: true,
        category: { select: { name: true } },
        savingsGoal: { select: { name: true } },
      },
      orderBy: { nextDate: "asc" },
    }),
  ]);

  // Částky jako čísla, aby se s nimi dalo dál počítat.
  const monthExpenses = withNumberAmounts(monthExpenseRows.filter(hasCategory));

  const categoryExpenses = new Map<string, AssistantCategoryExpense>();

  for (const expense of monthExpenses) {
    const existing = categoryExpenses.get(expense.categoryId);

    if (existing) {
      existing.amount = roundMoneyAmount(existing.amount + expense.amount);
    } else {
      categoryExpenses.set(expense.categoryId, {
        categoryName: expense.category.name,
        amount: expense.amount,
      });
    }
  }

  const savedByGoal = netSavedByGoal(
    savingsTotals.map((row) => ({
      savingsGoalId: row.savingsGoalId,
      type: row.type,
      amount: toNumber(row._sum.amount),
    })),
  );

  const currentMonthIncome = sumOfType(monthTotals, "income");
  const currentMonthExpenses = sumOfType(monthTotals, "expense");
  const currentYearIncome = sumOfType(yearTotals, "income");
  const currentYearExpenses = sumOfType(yearTotals, "expense");

  return {
    wallet: { name: wallet.name },

    period: { currentMonthLabel: month.label, currentYear: year },

    totals: {
      currentMonthIncome,
      currentMonthExpenses,
      currentMonthBalance: roundMoneyAmount(
        currentMonthIncome - currentMonthExpenses,
      ),
      currentMonthSaved: savedOfTotals(monthTotals),
      currentYearIncome,
      currentYearExpenses,
      currentYearBalance: roundMoneyAmount(
        currentYearIncome - currentYearExpenses,
      ),
      currentYearSaved: savedOfTotals(yearTotals),
      walletBalance:
        sumWalletBalances(
          allTimeTotals.map((row) => ({
            walletId,
            type: row.type,
            amount: toNumber(row._sum.amount),
          })),
          // Včetně počátečního zůstatku peněženky (WAL-1).
          new Map([[walletId, toNumber(wallet.openingBalance)]]),
        ).get(walletId) ?? 0,
      savingsTotal: savedOfTotals(allTimeTotals),
    },

    categoryExpensesThisMonth: Array.from(categoryExpenses.values()).sort(
      (a, b) => b.amount - a.amount,
    ),

    // Výdaje jsou z databáze seřazené od největšího.
    largestExpensesThisMonth: monthExpenses
      .slice(0, LARGEST_EXPENSES_COUNT)
      .map((expense) => ({
        title: expense.note || expense.category.name,
        amount: expense.amount,
        categoryName: expense.category.name,
        date: utcDateToDateOnly(expense.date),
      })),

    budgets: budgets.map((budget) => {
      const spentAmount = calculateBudgetSpentAmount(budget, monthExpenses);

      const totalAmount = toNumber(budget.totalAmount);

      return {
        name: budget.name,
        totalAmount,
        spentAmount,
        remainingAmount: roundMoneyAmount(
          Math.max(totalAmount - spentAmount, 0),
        ),
        categoryLimits: budget.categoryLimits.map((limit) => ({
          categoryName: limit.category.name,
          limitAmount: toNumber(limit.amount),
        })),
      };
    }),

    savingsGoals: savingsGoals.map((goal) => {
      const currentAmount = savedByGoal.get(goal.id) ?? 0;

      const targetAmount = toNumber(goal.targetAmount);

      return {
        name: goal.name,
        targetAmount,
        currentAmount,
        remainingAmount: roundMoneyAmount(
          Math.max(targetAmount - currentAmount, 0),
        ),
      };
    }),

    recurringTransactions: recurringTransactions
      .filter(hasCategory)
      .map((transaction) => ({
        name: transaction.name,
        amount: toNumber(transaction.amount),
        type: transaction.type,
        frequency: transaction.frequency,
        status: transaction.status,
        nextDate: utcDateToDateOnly(transaction.nextDate),
        categoryName: transaction.category.name,
      })),

    recurringDeposits: recurringTransactions.flatMap((plan) =>
      plan.savingsGoal
        ? [
            {
              goalName: plan.savingsGoal.name,
              amount: toNumber(plan.amount),
              frequency: plan.frequency,
              status: plan.status,
              nextDate: utcDateToDateOnly(plan.nextDate),
            },
          ]
        : [],
    ),
  };
}

export async function getAssistantConversations(
  walletId: string,
): Promise<AssistantConversationListItem[]> {
  await requireApiWalletAccess(walletId);

  const conversations = await prisma.assistantConversation.findMany({
    where: { walletId },
    orderBy: { updatedAt: "desc" },
    include: LAST_MESSAGE_PREVIEW_INCLUDE,
  });

  return conversations.map(mapConversationListItem);
}

/*
 * Konverzace se hledá rovnou podle vlastníka peněženky. Cizí i
 * neexistující konverzace tak shodně vrátí null (404) a z odpovědi
 * nejde poznat, zda konverzace s daným ID existuje.
 */
async function ownedConversationWhere(conversationId: string) {
  const userId = await requireApiUserId();

  return { id: conversationId, wallet: { userId } };
}

export async function getAssistantConversationDetail(
  conversationId: string,
): Promise<AssistantConversationDetail | null> {
  const conversation = await prisma.assistantConversation.findFirst({
    where: await ownedConversationWhere(conversationId),
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });

  if (!conversation) return null;

  return {
    id: conversation.id,
    title: conversation.title,
    messages: conversation.messages.map(mapAssistantMessage),
  };
}

export async function renameAssistantConversation({
  conversationId,
  title,
}: {
  conversationId: string;
  title: string;
}): Promise<AssistantConversationListItem | null> {
  const conversation = await prisma.assistantConversation.findFirst({
    where: await ownedConversationWhere(conversationId),
    select: { id: true },
  });

  if (!conversation) return null;

  const updatedConversation = await prisma.assistantConversation.update({
    where: { id: conversationId },
    data: { title },
    include: LAST_MESSAGE_PREVIEW_INCLUDE,
  });

  return mapConversationListItem(updatedConversation);
}

export async function deleteAssistantConversation(conversationId: string) {
  const { count } = await prisma.assistantConversation.deleteMany({
    where: await ownedConversationWhere(conversationId),
  });

  return count > 0;
}
