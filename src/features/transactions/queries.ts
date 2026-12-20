import {
  isWalletShared,
  RECORD_AUTHOR_SELECT,
  toRecordAuthor,
} from "@/lib/record-author";
import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/decimal";

import { requireWalletAccess } from "@/lib/auth-utils";

import { utcDateToDateOnly } from "@/lib/date-only";

import { capitalizeFirstLetter } from "@/lib/formatters";

import { parseCategoryIconId } from "@/features/categories/category-icon-preset";

import { resolveHistoryPeriod, type HistoryPeriod } from "@/lib/history/period";

import {
  getTrailingMonthKeys,
  getTrendEndMonth,
  monthKeyToUtcStart,
  shiftMonthKey,
  TREND_MAX_MONTHS,
} from "@/features/dashboard/trend";

import {
  addsToWallet,
  hasCategory,
  parseTransactionKind,
} from "@/lib/transaction-type";

import {
  SAVINGS_MOVEMENT_COLOR,
  SAVINGS_MOVEMENT_ICON,
  savingsMovementSubtitle,
} from "@/features/savings/savings-display";

import {
  buildCategoryTrend,
  type CategoryTrend,
  type CategoryTrendInput,
} from "./category-trend";

import type {
  TransactionGroup,
  TransactionItem,
  TransactionsPageData,
} from "./types";
import { getAddTransactionFormOptions } from "./get-add-transaction-form-options";

interface GetTransactionsPageDataInput {
  walletId: string;

  /**
   * Query potřebuje pouze databázové
   * hranice vybraného měsíce.
   *
   * Nezávisí na hodnotách pickeru.
   */
  period: Pick<HistoryPeriod, "start" | "endExclusive">;
}

export async function getTransactionsPageData({
  walletId,
  period,
}: GetTransactionsPageDataInput): Promise<TransactionsPageData> {
  await requireWalletAccess(walletId);

  const [transactionsDb, formOptions, isShared] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        walletId,

        date: {
          gte: period.start,

          lt: period.endExclusive,
        },
      },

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

  const groupsMap = new Map<string, TransactionGroup>();

  transactionsDb.forEach((transaction) => {
    const type = parseTransactionKind(transaction.type);

    const dateString = utcDateToDateOnly(transaction.date);

    const rawDateLabel = new Intl.DateTimeFormat("cs-CZ", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(transaction.date);

    const dateLabel = capitalizeFirstLetter(rawDateLabel);

    const rawAmount = toNumber(transaction.amount);

    const displayAmount = addsToWallet(type)
      ? Math.abs(rawAmount)
      : -Math.abs(rawAmount);

    const common = {
      id: transaction.id,
      amount: displayAmount,
      rawAmount,

      note: transaction.note || "",
      date: dateString,
      tagIds: transaction.tags.map((tag) => tag.id),

      // Štítky v řádku podle názvu (stejně jako ve výběru štítků).
      tags: transaction.tags
        .map((tag) => ({ id: tag.id, label: tag.name, color: tag.color }))
        .sort((a, b) => a.label.localeCompare(b.label, "cs")),

      excludedBudgetIds: transaction.budgetExclusions.map(
        (exclusion) => exclusion.budgetId,
      ),

      author: toRecordAuthor(transaction.createdBy, isShared),
    };

    let item: TransactionItem;

    if (type === "deposit" || type === "withdrawal") {
      // Vklad a výběr nemají kategorii; jmenují se podle cíle spoření.
      const goalName = transaction.savingsGoal?.name ?? "";

      const goalDeleted = Boolean(transaction.savingsGoal?.deletedAt);

      item = {
        ...common,
        type,
        title: transaction.note || goalName,

        // Pod nadpisem vždy i cíl (SAV-4).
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
      };
    } else if (hasCategory(transaction)) {
      item = {
        ...common,
        type,
        title: transaction.note || transaction.category.name,

        category: transaction.category.name,
        categoryId: transaction.categoryId,
        categoryColor: transaction.category.color,
        icon: parseCategoryIconId(transaction.category.icon, type),

        savingsGoalName: null,
      };
    } else {
      // Nenastane: příjem a výdaj mají kategorii vždy (CHECK v databázi).
      return;
    }

    const existingGroup = groupsMap.get(dateString);

    if (existingGroup) {
      existingGroup.items.push(item);

      return;
    }

    groupsMap.set(dateString, { id: dateString, dateLabel, items: [item] });
  });

  /*
   * Souhrn a součty podle kategorií se počítají v prohlížeči
   * z vyfiltrovaných transakcí (viz filter-transactions.ts).
   */
  return {
    groups: Array.from(groupsMap.values()),

    formOptions,
  };
}

/**
 * Útrata (nebo příjmy) vybraných kategorií po měsících pro graf
 * na stránce Transakce (rozhodnutí 18). Období je 12 měsíců končících
 * aktuálním měsícem jako graf vývoje na Přehledu – při přepnutí
 * měsíce se osa nemění, jen zvýraznění; u měsíce staršího než 12
 * měsíců končí jím (H4).
 *
 * Vybrané štítky zúží součty stejně jako seznam: transakce musí mít
 * aspoň jeden z nich. Sčítá databáze; hodnoty jdou do dotazu jako
 * parametry (${…} v $queryRaw), takže nehrozí SQL injection.
 * Podmínka na peněženku platí pro transakce i kategorie, cizí ID
 * proto nic nevrátí.
 */
export async function getCategoryTrend(
  walletId: string,
  input: CategoryTrendInput,
): Promise<CategoryTrend> {
  const currentMonth = resolveHistoryPeriod(undefined).key;

  // Neplatný měsíc vede na aktuální; starší měsíc ukončí graf (H4).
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
