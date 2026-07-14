// src/features/transactions/queries.ts

import { prisma } from "@/lib/prisma";
import {
  requireWalletAccess,
} from "@/lib/auth-utils";

import {
  parseCategoryIconId,
} from "@/features/categories/category-icon-preset";

import type {
  AddTransactionFormOptions,
  MonthlyCategoryExpenseItem,
  TransactionGroup,
  TransactionItem,
  TransactionsPageData,
  TransactionType,
} from "./types";

function parseTransactionType(
  value: string,
): TransactionType {
  if (
    value === "income" ||
    value === "expense"
  ) {
    return value;
  }

  throw new Error(
    `Neplatný typ transakce: ${value}`,
  );
}

export async function getTransactionsPageData(
  walletId: string,
): Promise<TransactionsPageData> {
  await requireWalletAccess(walletId);

  const [
    transactionsDb,
    categoriesDb,
    tagsDb,
  ] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        walletId,
      },
      orderBy: {
        date: "desc",
      },
      include: {
        category: true,
        tags: true,
      },
    }),

    prisma.category.findMany({
      where: {
        walletId,
      },
      orderBy: [
        {
          type: "asc",
        },
        {
          name: "asc",
        },
      ],
    }),

    prisma.tag.findMany({
      where: {
        walletId,
      },
      orderBy: {
        name: "asc",
      },
    }),
  ]);

  let totalIncome = 0;
  let totalExpenses = 0;

  transactionsDb.forEach(
    (transaction) => {
      if (
        transaction.type === "income"
      ) {
        totalIncome += transaction.amount;
      }

      if (
        transaction.type === "expense"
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
        transaction.date
          .toISOString()
          .split("T")[0];

      const rawDateLabel =
        new Intl.DateTimeFormat(
          "cs-CZ",
          {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          },
        ).format(transaction.date);

      const dateLabel =
        rawDateLabel
          .charAt(0)
          .toUpperCase() +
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
        icon: parseCategoryIconId(
          transaction.category.icon,
          type,
        ),

        note:
          transaction.note || "",
        date:
          transaction.date.toISOString(),
        tagIds:
          transaction.tags.map(
            (tag) => tag.id,
          ),
      };

      const existingGroup =
        groupsMap.get(dateString);

      if (existingGroup) {
        existingGroup.items.push(item);
      } else {
        groupsMap.set(dateString, {
          id: dateString,
          dateLabel,
          items: [item],
        });
      }
    },
  );

  const formOptions: AddTransactionFormOptions =
  {
    categories:
      categoriesDb.map(
        (category) => {
          const type =
            parseTransactionType(
              category.type,
            );

          return {
            value: category.id,
            label: category.name,
            type,
            color: category.color,
            icon: parseCategoryIconId(
              category.icon,
              type,
            ),
          };
        },
      ),

    repeats: [
      {
        value: "none",
        label: "Neopakovat",
      },
      {
        value: "weekly",
        label: "Každý týden",
      },
      {
        value: "monthly",
        label: "Každý měsíc",
      },
    ],

    tags: tagsDb.map(
      (tag) => ({
        id: tag.id,
        label: tag.name,
      }),
    ),
  };

  const now = new Date();

  const currentMonthStart =
    new Date(
      now.getFullYear(),
      now.getMonth(),
      1,
    );

  const nextMonthStart =
    new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      1,
    );

  const currentMonthLabel =
    new Intl.DateTimeFormat(
      "cs-CZ",
      {
        month: "long",
        year: "numeric",
      },
    ).format(now);

  const categoryExpensesMap =
    new Map<
      string,
      MonthlyCategoryExpenseItem
    >();

  transactionsDb.forEach(
    (transaction) => {
      if (
        transaction.type !==
        "expense"
      ) {
        return;
      }

      if (
        transaction.date <
        currentMonthStart
      ) {
        return;
      }

      if (
        transaction.date >=
        nextMonthStart
      ) {
        return;
      }

      const amount = Math.abs(
        transaction.amount,
      );

      const existing =
        categoryExpensesMap.get(
          transaction.categoryId,
        );

      if (existing) {
        existing.amount += amount;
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
        -Math.abs(totalExpenses),
      balance:
        totalIncome -
        totalExpenses,
      periodLabel:
        "Aktuální přehled",
    },

    groups: Array.from(
      groupsMap.values(),
    ),

    formOptions,

    categoryExpensesThisMonth: {
      periodLabel:
        currentMonthLabel,
      total:
        categoryExpenseTotal,
      items:
        categoryExpenseItems,
    },
  };
}