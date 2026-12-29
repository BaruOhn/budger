import { Prisma } from "@prisma/client";

import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import {
  SAVINGS_MOVEMENT_COLOR,
  SAVINGS_MOVEMENT_ICON,
  savingsMovementSubtitle,
} from "@/features/savings/savings-display";
import { requireWalletAccess } from "@/lib/auth-utils";
import { getTrendEndMonth, TREND_MAX_MONTHS } from "@/lib/charts/trend-period";
import { sortByCzechName } from "@/lib/czech-sort";
import { formatWeekdayDate } from "@/lib/date-label";
import { utcDateToDateOnly } from "@/lib/date-only";
import { toNumber } from "@/lib/decimal";
import { capitalizeFirstLetter } from "@/lib/formatters";
import {
  getCurrentMonthKey,
  getTrailingMonthKeys,
  monthKeyToUtcStart,
  resolveHistoryPeriod,
  shiftMonthKey,
  type HistoryPeriod,
} from "@/lib/month-period";
import { prisma } from "@/lib/prisma";
import {
  isWalletShared,
  RECORD_AUTHOR_SELECT,
  toRecordAuthor,
} from "@/lib/record-author";
import {
  hasCategory,
  parseTransactionKind,
  parseTransactionType,
  signedForWallet,
} from "@/lib/transaction-type";

import {
  buildCategoryTrend,
  type CategoryTrend,
  type CategoryTrendInput,
} from "./category-trend";
import type {
  AddTransactionFormOptions,
  TransactionItem,
  TransactionsPageData,
} from "./types";

/**
 * Načte transakce vybraného měsíce seskupené po dnech a možnosti okna
 * transakce.
 *
 * Souhrn a součty podle kategorií počítá až prohlížeč z vyfiltrovaných
 * transakcí, aby filtrování nepotřebovalo další dotazy.
 */
export async function getTransactionsPageData({
  walletId,
  period,
}: {
  walletId: string;
  period: Pick<HistoryPeriod, "start" | "endExclusive">;
}): Promise<TransactionsPageData> {
  await requireWalletAccess(walletId);

  const [transactionsDb, formOptions, isShared] = await Promise.all([
    prisma.transaction.findMany({
      where: { walletId, date: { gte: period.start, lt: period.endExclusive } },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: {
        category: true,
        tags: true,
        budgetExclusions: { select: { budgetId: true } },
        savingsGoal: {
          select: { id: true, name: true, color: true, deletedAt: true },
        },
        createdBy: RECORD_AUTHOR_SELECT,
      },
    }),
    getAddTransactionFormOptions(walletId),
    isWalletShared(walletId),
  ]);

  const items = transactionsDb.flatMap((transaction): TransactionItem[] => {
    const type = parseTransactionKind(transaction.type);
    const rawAmount = toNumber(transaction.amount);

    const common = {
      id: transaction.id,
      amount: signedForWallet(type, rawAmount),
      rawAmount,
      note: transaction.note || "",
      date: utcDateToDateOnly(transaction.date),
      tagIds: transaction.tags.map((tag) => tag.id),
      // Stejné pořadí jako ve výběru štítků.
      tags: sortByCzechName(
        transaction.tags.map((tag) => ({
          id: tag.id,
          label: tag.name,
          color: tag.color,
        })),
        (tag) => tag.label,
      ),
      excludedBudgetIds: transaction.budgetExclusions.map(
        (exclusion) => exclusion.budgetId,
      ),

      author: toRecordAuthor(transaction.createdBy, isShared),
    };

    if (type === "deposit" || type === "withdrawal") {
      // Vklad a výběr nemají kategorii, jmenují se podle cíle spoření.
      const goalName = transaction.savingsGoal?.name ?? "";
      const goalDeleted = Boolean(transaction.savingsGoal?.deletedAt);

      return [
        {
          ...common,
          type,
          title: transaction.note || goalName,
          // Cíl je pod nadpisem vždy, i když nadpisem je poznámka.
          category: savingsMovementSubtitle({
            type,
            goalName,
            hasNote: Boolean(transaction.note),
            goalDeleted,
          }),
          categoryId: null,
          categoryColor: SAVINGS_MOVEMENT_COLOR,
          icon: SAVINGS_MOVEMENT_ICON,

          savingsGoalName: goalName,
          savingsGoalDeleted: goalDeleted,
          savingsGoalId: transaction.savingsGoalId ?? "",
          savingsGoalColor:
            transaction.savingsGoal?.color ?? SAVINGS_MOVEMENT_COLOR,
        },
      ];
    }

    // Příjem a výdaj mají kategorii vždy (CHECK v databázi), podmínka je pro TypeScript.
    if (!hasCategory(transaction)) {
      return [];
    }

    return [
      {
        ...common,
        type,
        title: transaction.note || transaction.category.name,
        category: transaction.category.name,
        categoryId: transaction.categoryId,
        categoryColor: transaction.category.color,
        icon: parseCategoryIconId(transaction.category.icon, type),

        savingsGoalName: null,
      },
    ];
  });

  // Skupiny drží pořadí transakcí, nejnovější den je proto první.
  const itemsByDay = Map.groupBy(items, (item) => item.date);

  return {
    groups: Array.from(itemsByDay, ([day, dayItems]) => ({
      id: day,
      dateLabel: capitalizeFirstLetter(formatWeekdayDate(day)),
      items: dayItems,
    })),
    formOptions,
  };
}

/**
 * Načte výdaje nebo příjmy vybraných kategorií po měsících pro graf
 * na stránce Transakce.
 *
 * Období je 12 měsíců končících aktuálním měsícem jako graf vývoje na
 * Přehledu, takže se osa při přepnutí měsíce nemění. U měsíce staršího
 * než 12 měsíců graf končí jím. Vybrané štítky zúží součty stejně jako
 * seznam.
 */
export async function getCategoryTrend(
  walletId: string,
  input: CategoryTrendInput,
): Promise<CategoryTrend> {
  const currentMonth = getCurrentMonthKey();

  // Neplatný měsíc vede na aktuální.
  const endMonth = getTrendEndMonth(
    resolveHistoryPeriod(input.endMonth).key,
    currentMonth,
  );

  const monthKeys = getTrailingMonthKeys(endMonth, TREND_MAX_MONTHS);

  const tagCondition =
    input.tagIds.length > 0
      ? Prisma.sql`AND EXISTS (
          SELECT 1 FROM "_TagToTransaction" AS tt
          WHERE tt."B" = t."id" AND tt."A" IN (${Prisma.join(input.tagIds)})
        )`
      : Prisma.empty;

  const [rows, categories] = await Promise.all([
    // Hodnoty v ${…} jdou do databáze jako parametry, ne jako text SQL.
    prisma.$queryRaw<
      { month: string; categoryId: string; amount: Prisma.Decimal }[]
    >`
      SELECT to_char(t."date", 'YYYY-MM') AS "month", t."categoryId", SUM(t."amount") AS "amount"
      FROM "Transaction" AS t
      WHERE t."walletId" = ${walletId}
        AND t."type" = ${input.type}
        AND t."categoryId" IN (${Prisma.join(input.categoryIds)})
        AND t."date" >= ${monthKeyToUtcStart(monthKeys[0])}
        AND t."date" < ${monthKeyToUtcStart(shiftMonthKey(currentMonth, 1))}
        ${tagCondition}
      GROUP BY 1, 2
    `,

    // I archivovaná kategorie může mít v historii transakce.
    prisma.category.findMany({
      where: { walletId, id: { in: input.categoryIds } },
      select: { id: true, name: true, color: true },
    }),
  ]);

  return buildCategoryTrend(
    monthKeys,
    categories,
    rows.map((row) => ({
      month: row.month,
      categoryId: row.categoryId,
      amount: toNumber(row.amount),
    })),
  );
}

/**
 * Načte aktivní kategorie, štítky a rozpočty peněženky pro okno
 * transakce, seřazené podle české abecedy.
 *
 * Archivované štítky vracíme taky: okno je ukáže, jen když je už
 * upravovaná transakce má.
 */
export async function getAddTransactionFormOptions(
  walletId: string,
): Promise<AddTransactionFormOptions> {
  const [categories, tags, budgets] = await Promise.all([
    prisma.category.findMany({ where: { walletId, archivedAt: null } }),
    prisma.tag.findMany({ where: { walletId } }),
    prisma.budget.findMany({
      where: { walletId },
      orderBy: [{ startDate: "desc" }, { lastActivityAt: "desc" }],
      select: {
        id: true,
        name: true,
        startDate: true,
        categoryLimits: { select: { categoryId: true } },
      },
    }),
  ]);

  return {
    categories: sortByCzechName(
      categories.map((category) => {
        const type = parseTransactionType(category.type);

        return {
          value: category.id,
          label: category.name,
          type,
          color: category.color,
          icon: parseCategoryIconId(category.icon, type),
        };
      }),
      (category) => category.label,
    ),
    tags: sortByCzechName(
      tags.map((tag) => ({
        id: tag.id,
        label: tag.name,
        color: tag.color,
        archived: tag.archivedAt !== null,
      })),
      (tag) => tag.label,
    ),
    budgets: budgets.map((budget) => ({
      id: budget.id,
      label: budget.name,
      month: budget.startDate.toISOString().slice(0, 7),
      categoryIds: budget.categoryLimits.map((limit) => limit.categoryId),
    })),
  };
}
