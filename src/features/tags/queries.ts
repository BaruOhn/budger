import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { TagsPageData } from "./types";

export async function getTagsPageData(walletId: string): Promise<TagsPageData> {
  // Ověření přístupu k peněžence
  await requireWalletAccess(walletId);

  // Načtení všech štítků pro danou peněženku
  const tags = await prisma.tag.findMany({
    where: { walletId },
    orderBy: { name: 'asc' }, // Seřazeno abecedně
  });

  return { tags };
}