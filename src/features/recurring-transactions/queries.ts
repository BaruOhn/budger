import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { RecurringPageData, RecurringTransaction } from "./types";

export async function getRecurringPageData(walletId: string): Promise<RecurringPageData> {
  await requireWalletAccess(walletId);

  const [itemsDb, categoriesDb] = await Promise.all([
    prisma.recurringTransaction.findMany({
      where: { walletId },
      orderBy: { nextDate: 'asc' },
      include: { category: true }
    }),
    prisma.category.findMany({
      where: { walletId },
      orderBy: { name: 'asc' }
    })
  ]);

  const items: RecurringTransaction[] = itemsDb.map(item => ({
    id: item.id,
    label: item.name,
    amount: item.amount,
    type: item.type as "income" | "expense",
    frequency: item.frequency as any,
    categoryId: item.categoryId,
    categoryName: item.category.name,
    categoryIcon: item.category.icon,
    nextDate: item.nextDate.toISOString(),
  }));

  const categories = categoriesDb.map(c => ({
    id: c.id,
    name: c.name
  }));

  return { items, categories };
}