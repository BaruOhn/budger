import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { CategoriesPageData } from "./types";

export async function getCategoriesPageData(walletId: string): Promise<CategoriesPageData> {
  // Ověření přístupu k peněžence
  await requireWalletAccess(walletId);

  // Načtení všech kategorií pro danou peněženku
  const categories = await prisma.category.findMany({
    where: { walletId },
    orderBy: { name: 'asc' }, // Seřazeno abecedně
  });

  // Rozdělení na příjmy a výdaje
  return {
    expense: categories.filter(c => c.type === 'expense') as any, // as any řeší přetypování na tvůj přesný typ Category
    income: categories.filter(c => c.type === 'income') as any,
  };
}