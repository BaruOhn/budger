import type { Prisma } from "@prisma/client";

import { buildBudgetPace } from "@/features/budgets/budget-pace";
import {
  calculateBudgetSpentAmount,
  filterBudgetTransactions,
  sumSpentByCategory,
  type BudgetSpendingTransaction,
} from "@/features/budgets/budget-spending";
import { parseRecurrenceFrequency } from "@/features/recurring-transactions/recurrence";
import { netSavedAmount } from "@/features/savings/goal-balance";
import type { SavingsGoalListEntry } from "@/features/savings/types";
import { sumWalletBalance } from "@/features/wallets/balance";
import { roundMoneyAmount } from "@/lib/amount";
import { utcDateToDateOnly, type DateOnlyString } from "@/lib/date-only";
import { toNumber } from "@/lib/decimal";
import type { MonthKey } from "@/lib/month-period";
import { amountOfType, type TypeTotal } from "@/lib/transaction-totals";
import type { TransactionType } from "@/lib/transaction-type";

import { monthlyEquivalent } from "./context-helpers";
import type {
  AssistantBudgetContext,
  AssistantCategoryBreakdown,
  AssistantCategoryTotal,
  AssistantRecurringPayment,
  AssistantSavingsGoalContext,
  AssistantWalletContext,
} from "./types";

// Součet jedné kategorie a typu, jak ho vrací `groupBy`.
interface CategoryRow {
  categoryId: string | null;
  type: string;
  _sum: { amount: Prisma.Decimal | null };
  _count: { _all: number };
}

interface BudgetRow {
  id: string;
  name: string;
  totalAmount: Prisma.Decimal;
  categoryLimits: {
    categoryId: string;
    amount: Prisma.Decimal;
    category: { name: string };
  }[];
}

interface PaymentRow {
  name: string;
  amount: Prisma.Decimal;
  type: string;
  frequency: string;
  status: string;
  nextDate: Date;
  category: { name: string };
}

/**
 * Sestaví součty měsíce, roku a celé peněženky ze součtů podle typu
 * transakce.
 */
export function buildContextTotals({
  month,
  year,
  previousYearSamePeriod,
  allTime,
  openingBalance,
}: {
  month: readonly TypeTotal[];
  year: readonly TypeTotal[];
  previousYearSamePeriod: readonly TypeTotal[];
  allTime: readonly TypeTotal[];
  openingBalance: number;
}): AssistantWalletContext["totals"] {
  const currentMonthIncome = amountOfType(month, "income");
  const currentMonthExpenses = amountOfType(month, "expense");
  const currentYearIncome = amountOfType(year, "income");
  const currentYearExpenses = amountOfType(year, "expense");

  return {
    currentMonthIncome,
    currentMonthExpenses,
    currentMonthBalance: roundMoneyAmount(
      currentMonthIncome - currentMonthExpenses,
    ),
    currentMonthSaved: netSavedAmount(month),
    currentYearIncome,
    currentYearExpenses,
    currentYearBalance: roundMoneyAmount(
      currentYearIncome - currentYearExpenses,
    ),
    currentYearSaved: netSavedAmount(year),
    previousYearSamePeriodIncome: amountOfType(
      previousYearSamePeriod,
      "income",
    ),
    previousYearSamePeriodExpenses: amountOfType(
      previousYearSamePeriod,
      "expense",
    ),
    walletBalance: sumWalletBalance(allTime, openingBalance),
    savingsTotal: netSavedAmount(allTime),
  };
}

/** Rozdělí součty kategorií na výdaje a příjmy, od nejvyšší částky. */
export function categoryRowsToContext(
  rows: readonly CategoryRow[],
  categoryNameById: ReadonlyMap<string, string>,
): AssistantCategoryBreakdown {
  const ofType = (type: TransactionType): AssistantCategoryTotal[] =>
    rows
      .flatMap((row) => {
        const categoryName =
          row.type === type && row.categoryId !== null
            ? categoryNameById.get(row.categoryId)
            : undefined;

        return categoryName
          ? [
              {
                categoryName,
                amount: toNumber(row._sum.amount),
                transactionCount: row._count._all,
              },
            ]
          : [];
      })
      .sort((a, b) => b.amount - a.amount);

  return { expenses: ofType("expense"), income: ofType("income") };
}

/**
 * Spočítá čerpání rozpočtu stejně jako stránka Rozpočty.
 *
 * @param monthExpenses všechny výdaje měsíce rozpočtu, sledované si
 *   vybere sám.
 */
export function budgetToContext(
  budget: BudgetRow,
  monthExpenses: readonly (BudgetSpendingTransaction & { date: Date })[],
  { monthKey, today }: { monthKey: MonthKey; today: DateOnlyString },
): AssistantBudgetContext {
  const totalAmount = toNumber(budget.totalAmount);
  const tracked = filterBudgetTransactions(budget, monthExpenses);
  const spentByCategory = sumSpentByCategory(tracked);
  const spentAmount = calculateBudgetSpentAmount(budget, monthExpenses);
  const pace = buildBudgetPace({
    monthKey,
    total: totalAmount,
    transactions: tracked.map((expense) => ({
      date: utcDateToDateOnly(expense.date),
      amount: expense.amount,
    })),
    today,
  });

  return {
    name: budget.name,
    totalAmount,
    spentAmount,
    remainingAmount: roundMoneyAmount(totalAmount - spentAmount),
    perDayRemaining: pace.perDayRemaining,
    aheadOfPlan: pace.aheadOfPace,
    categoryLimits: budget.categoryLimits.map((limit) => ({
      categoryName: limit.category.name,
      limitAmount: toNumber(limit.amount),
      spentAmount: spentByCategory.get(limit.categoryId) ?? 0,
    })),
  };
}

/** Převede cíl spoření i s jeho pravidelnými vklady, bez interních ID. */
export function goalToContext({
  goal,
  forecast,
}: SavingsGoalListEntry): AssistantSavingsGoalContext {
  return {
    name: goal.name,
    targetAmount: goal.targetAmount,
    currentAmount: goal.currentAmount,
    remainingAmount: forecast.remaining,
    isReached: forecast.isReached,
    monthlyAverage: forecast.monthlyAverage,
    estimatedCompletionMonth: forecast.estimatedMonthKey,
    recurringDeposits: goal.recurringDeposits.map(
      ({ amount, frequency, status }) => ({
        amount,
        frequency,
        monthlyAmount: monthlyEquivalent(amount, frequency),
        status,
      }),
    ),
  };
}

/** Převede pravidelný příjem nebo výdaj a přepočte ho na měsíc. */
export function recurringPaymentToContext(
  plan: PaymentRow,
): AssistantRecurringPayment {
  const amount = toNumber(plan.amount);
  const frequency = parseRecurrenceFrequency(plan.frequency);

  return {
    name: plan.name,
    amount,
    type: plan.type,
    frequency,
    monthlyAmount: monthlyEquivalent(amount, frequency),
    status: plan.status,
    nextDate: utcDateToDateOnly(plan.nextDate),
    categoryName: plan.category.name,
  };
}

/**
 * Sečte měsíční částky pravidelných plateb a vkladů. Pozastavené
 * nepočítáme, peníze z nich teď neodcházejí ani nepřicházejí.
 */
export function sumRecurringMonthly(
  payments: readonly AssistantRecurringPayment[],
  goals: readonly AssistantSavingsGoalContext[],
): AssistantWalletContext["recurringMonthlyTotals"] {
  const activeTotal = (
    items: readonly { monthlyAmount: number; status: string }[],
  ) =>
    roundMoneyAmount(
      items
        .filter((item) => item.status === "ACTIVE")
        .reduce((sum, item) => sum + item.monthlyAmount, 0),
    );

  return {
    expenses: activeTotal(payments.filter(({ type }) => type === "expense")),
    income: activeTotal(payments.filter(({ type }) => type === "income")),
    savingsDeposits: activeTotal(
      goals.flatMap((goal) => goal.recurringDeposits),
    ),
  };
}
