import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/decimal";

import { requireWalletAccess } from "@/lib/auth-utils";

import { utcDateToDateOnly } from "@/lib/dateOnly";

import { capitalizeFirstLetter } from "@/lib/formatters";

import { parseCategoryIconId } from "@/features/categories/category-icon-preset";

import type { HistoryPeriod } from "@/lib/history/period";

import {
  addsToWallet,
  hasCategory,
  parseTransactionKind,
} from "@/lib/transaction-type";

import {
  SAVINGS_MOVEMENT_COLOR,
  SAVINGS_MOVEMENT_ICON,
  SAVINGS_MOVEMENT_LABELS,
} from "@/features/savings/savings-display";

import type {
  TransactionGroup,
  TransactionItem,
  TransactionsPageData,
} from "./types";
import { getAddTransactionFormOptions } from "./getAddTransactionFormOptions";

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

  const [transactionsDb, formOptions] = await Promise.all([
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

        savingsGoal: { select: { name: true } },
      },
    }),

    getAddTransactionFormOptions(walletId),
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

      excludedBudgetIds: transaction.budgetExclusions.map(
        (exclusion) => exclusion.budgetId,
      ),
    };

    let item: TransactionItem;

    if (type === "deposit" || type === "withdrawal") {
      // Vklad a výběr nemají kategorii; jmenují se podle cíle spoření.
      const goalName = transaction.savingsGoal?.name ?? "";

      item = {
        ...common,
        type,
        title: transaction.note || goalName,

        category: SAVINGS_MOVEMENT_LABELS[type],
        categoryId: null,
        categoryColor: SAVINGS_MOVEMENT_COLOR,
        icon: SAVINGS_MOVEMENT_ICON,

        savingsGoalName: goalName,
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
   * z vyfiltrovaných transakcí (viz filterTransactions.ts).
   */
  return {
    groups: Array.from(groupsMap.values()),

    formOptions,
  };
}
