// src/features/transactions/queries.ts
import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { 
  TransactionsPageData, 
  TransactionGroup, 
  TransactionItem,
  TransactionType,
  TransactionIconKey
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

  return {
    summary: {
      totalIncome,
      totalExpenses: -Math.abs(totalExpenses),
      balance: totalIncome - totalExpenses,
      periodLabel: "Aktuální přehled",
    },
    groups: Array.from(groupsMap.values()),
    formOptions,
  };
}