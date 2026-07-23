//src/features/transactions/queries.ts
import { prisma } from "@/lib/prisma";

import {
  requireWalletAccess,
} from "@/lib/auth-utils";

import {
  utcDateToDateOnly,
} from "@/lib/dateOnly";

import {
  parseCategoryIconId,
} from "@/features/categories/category-icon-preset";

import type {
  HistoryPeriod,
} from "@/lib/history/period";

import {
  parseTransactionType,
} from "./transaction-type";

import type {
  AddTransactionFormOptions,
  MonthlyCategoryExpenseItem,
  TransactionGroup,
  TransactionItem,
  TransactionsPageData,
} from "./types";
import { getAddTransactionFormOptions } from "./getAddTransactionFormOptions";

interface GetTransactionsPageDataInput {
  walletId: string;

  /**
   * Query potřebuje pouze databázové
   * hranice a textový popisek.
   *
   * Nezávisí na hodnotách pickeru.
   */
  period: Pick<
    HistoryPeriod,
    | "start"
    | "endExclusive"
    | "label"
  >;
}

export async function getTransactionsPageData({
  walletId,
  period,
}: GetTransactionsPageDataInput): Promise<TransactionsPageData> {
  await requireWalletAccess(
    walletId,
  );

  const [
    transactionsDb,
    formOptions,
  ] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        walletId,

        date: {
          gte:
            period.start,

          lt:
            period.endExclusive,
        },
      },

      orderBy: [
        {
          date: "desc",
        },
        {
          createdAt: "desc",
        },
      ],

      include: {
        category: true,
        tags: true,

        budgetExclusions: {
          select: {
            budgetId: true,
          },
        },
      },
    }),

    getAddTransactionFormOptions(
      walletId,
    ),
  ]);

  let totalIncome = 0;
  let totalExpenses = 0;

  transactionsDb.forEach(
    (transaction) => {
      if (
        transaction.type ===
        "income"
      ) {
        totalIncome +=
          transaction.amount;
      }

      if (
        transaction.type ===
        "expense"
      ) {
        totalExpenses +=
          transaction.amount;
      }
    },
  );

  const groupsMap = new Map<
    string,
    TransactionGroup
  >();

  transactionsDb.forEach(
    (transaction) => {
      const type =
        parseTransactionType(
          transaction.type,
        );

      const dateString =
        utcDateToDateOnly(
          transaction.date,
        );

      const rawDateLabel =
        new Intl.DateTimeFormat(
          "cs-CZ",
          {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          },
        ).format(
          transaction.date,
        );

      const dateLabel =
        rawDateLabel
          .charAt(0)
          .toLocaleUpperCase(
            "cs-CZ",
          ) +
        rawDateLabel.slice(1);

      const displayAmount =
        type === "expense"
          ? -Math.abs(
            transaction.amount,
          )
          : Math.abs(
            transaction.amount,
          );

      const item: TransactionItem = {
        id: transaction.id,
        title:
          transaction.note ||
          transaction.category.name,
        amount: displayAmount,
        rawAmount:
          transaction.amount,
        type,

        category:
          transaction.category.name,
        categoryId:
          transaction.categoryId,
        categoryColor:
          transaction.category.color,
        icon:
          parseCategoryIconId(
            transaction.category.icon,
            type,
          ),

        note:
          transaction.note || "",
        date: dateString,
        tagIds:
          transaction.tags.map(
            (tag) => tag.id,
          ),

        excludedBudgetIds:
          transaction.budgetExclusions.map(
            (exclusion) =>
              exclusion.budgetId,
          ),
      };

      const existingGroup =
        groupsMap.get(
          dateString,
        );

      if (existingGroup) {
        existingGroup.items.push(
          item,
        );

        return;
      }

      groupsMap.set(
        dateString,
        {
          id: dateString,
          dateLabel,
          items: [item],
        },
      );
    },
  );

  const categoryExpensesMap =
    new Map<
      string,
      MonthlyCategoryExpenseItem
    >();

  /*
   * transactionsDb už obsahuje pouze
   * transakce vybraného období.
   *
   * Další datumový filtr zde není potřeba.
   */
  transactionsDb.forEach(
    (transaction) => {
      if (
        transaction.type !==
        "expense"
      ) {
        return;
      }

      const amount =
        Math.abs(
          transaction.amount,
        );

      const existing =
        categoryExpensesMap.get(
          transaction.categoryId,
        );

      if (existing) {
        existing.amount +=
          amount;

        return;
      }

      categoryExpensesMap.set(
        transaction.categoryId,
        {
          categoryId:
            transaction.categoryId,
          categoryName:
            transaction.category.name,
          categoryColor:
            transaction.category.color,
          categoryIcon:
            parseCategoryIconId(
              transaction.category.icon,
              "expense",
            ),
          amount,
        },
      );
    },
  );

  const categoryExpenseItems =
    Array.from(
      categoryExpensesMap.values(),
    ).sort(
      (a, b) =>
        b.amount - a.amount,
    );

  const categoryExpenseTotal =
    categoryExpenseItems.reduce(
      (sum, item) =>
        sum + item.amount,
      0,
    );

  return {
    summary: {
      totalIncome,
      totalExpenses:
        -Math.abs(
          totalExpenses,
        ),
      balance:
        totalIncome -
        totalExpenses,
      periodLabel:
        period.label,
    },

    groups:
      Array.from(
        groupsMap.values(),
      ),

    formOptions,

    /*
     * Název property zatím ponecháváme
     * kvůli současnému veřejnému kontraktu.
     *
     * Data už ale odpovídají vybranému,
     * nikoliv nutně aktuálnímu měsíci.
     */
    categoryExpensesThisMonth: {
      periodLabel:
        period.label,
      total:
        categoryExpenseTotal,
      items:
        categoryExpenseItems,
    },
  };
}