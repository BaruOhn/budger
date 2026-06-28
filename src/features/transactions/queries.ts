// src/features/transactions/queries.ts
import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import {
  TransactionsPageData,
  TransactionGroup,
  TransactionItem,
  TransactionType,
  TransactionIconKey,
  MonthlyCategoryExpenseItem,
} from "./types";

export async function getTransactionsPageData(walletId: string): Promise<TransactionsPageData> {
  await requireWalletAccess(walletId);

  const [transactionsDb, categoriesDb, tagsDb] = await Promise.all([
    prisma.transaction.findMany({
      where: { walletId },
      orderBy: { date: 'desc' },
      include: { category: true, tags: true }, // Přidán include pro štítky
    }),
    prisma.category.findMany({
      where: { walletId },
      orderBy: { name: 'asc' },
    }),
    prisma.tag.findMany({
      where: { walletId },
      orderBy: { name: 'asc' },
    }),
  ]);

  let totalIncome = 0;
  let totalExpenses = 0;

  transactionsDb.forEach((t) => {
    if (t.type === "income") totalIncome += t.amount;
    if (t.type === "expense") totalExpenses += t.amount;
  });

  const groupsMap = new Map<string, TransactionGroup>();

  transactionsDb.forEach((t) => {
    const dateString = t.date.toISOString().split("T")[0];
    const dateLabel = new Intl.DateTimeFormat('cs-CZ', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    }).format(t.date);

    const displayAmount = t.type === "expense" ? -Math.abs(t.amount) : Math.abs(t.amount);

    const item: TransactionItem = {
      id: t.id,
      title: t.note || t.category.name,
      amount: displayAmount,
      rawAmount: t.amount, // Pro předvyplnění formuláře
      type: t.type as TransactionType,
      category: t.category.name,
      categoryId: t.categoryId, // Pro předvyplnění formuláře
      icon: t.category.icon as TransactionIconKey,
      note: t.note || "",
      date: t.date.toISOString(),
      tagIds: t.tags.map(tag => tag.id), // Seznam ID štítků pro formulář
    };

    if (!groupsMap.has(dateString)) {
      const capitalizedLabel = dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1);
      groupsMap.set(dateString, { id: dateString, dateLabel: capitalizedLabel, items: [] });
    }
    groupsMap.get(dateString)!.items.push(item);
  });

  const formOptions = {
    categories: categoriesDb.map(c => ({ value: c.id, label: c.name })),
    repeats: [
      { value: "none", label: "Neopakovat" },
      { value: "weekly", label: "Každý týden" },
      { value: "monthly", label: "Každý měsíc" },
    ],
    tags: tagsDb.map(t => ({ id: t.id, label: t.name })),
  };

  const now = new Date();

  const currentMonthStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  );

  const nextMonthStart = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    1
  );

  const currentMonthLabel = new Intl.DateTimeFormat("cs-CZ", {
    month: "long",
    year: "numeric",
  }).format(now);

  const categoryExpensesMap = new Map<string, MonthlyCategoryExpenseItem>();

  transactionsDb.forEach((transaction) => {
    if (transaction.type !== "expense") return;
    if (transaction.date < currentMonthStart) return;
    if (transaction.date >= nextMonthStart) return;

    const amount = Math.abs(transaction.amount);

    const existing = categoryExpensesMap.get(transaction.categoryId);

    if (existing) {
      existing.amount += amount;
      return;
    }

    categoryExpensesMap.set(transaction.categoryId, {
      categoryId: transaction.categoryId,
      categoryName: transaction.category.name,
      categoryColor: transaction.category.color,
      amount,
    });
  });

  const categoryExpensesThisMonthItems = Array.from(
    categoryExpensesMap.values()
  ).sort((a, b) => b.amount - a.amount);

  const categoryExpensesThisMonthTotal =
    categoryExpensesThisMonthItems.reduce(
      (sum, item) => sum + item.amount,
      0
    );

  return {
    summary: {
      totalIncome,
      totalExpenses: -Math.abs(totalExpenses),
      balance: totalIncome - totalExpenses,
      periodLabel: "Aktuální přehled",
    },
    groups: Array.from(groupsMap.values()),
    formOptions,
    categoryExpensesThisMonth: {
      periodLabel: currentMonthLabel,
      total: categoryExpensesThisMonthTotal,
      items: categoryExpensesThisMonthItems,
    },
  };
}