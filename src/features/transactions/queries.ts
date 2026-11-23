import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/decimal";

import { requireWalletAccess } from "@/lib/auth-utils";

import { utcDateToDateOnly } from "@/lib/dateOnly";

import { capitalizeFirstLetter } from "@/lib/formatters";

import { parseCategoryIconId } from "@/features/categories/category-icon-preset";

import type { HistoryPeriod } from "@/lib/history/period";

import { parseTransactionType } from "@/lib/transaction-type";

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
      },
    }),

    getAddTransactionFormOptions(walletId),
  ]);

  const groupsMap = new Map<string, TransactionGroup>();

  transactionsDb.forEach((transaction) => {
    const type = parseTransactionType(transaction.type);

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

    const displayAmount =
      type === "expense" ? -Math.abs(rawAmount) : Math.abs(rawAmount);

    const item: TransactionItem = {
      id: transaction.id,
      title: transaction.note || transaction.category.name,
      amount: displayAmount,
      rawAmount,
      type,

      category: transaction.category.name,
      categoryId: transaction.categoryId,
      categoryColor: transaction.category.color,
      icon: parseCategoryIconId(transaction.category.icon, type),

      note: transaction.note || "",
      date: dateString,
      tagIds: transaction.tags.map((tag) => tag.id),

      excludedBudgetIds: transaction.budgetExclusions.map(
        (exclusion) => exclusion.budgetId,
      ),
    };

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
