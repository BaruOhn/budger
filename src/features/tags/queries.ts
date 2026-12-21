import { requireWalletAccess } from "@/lib/auth-utils";
import { sortByCzechName } from "@/lib/czech-sort";
import { prisma } from "@/lib/prisma";

import type { Tag, TagsPageData } from "./types";

/**
 * Načte štítky peněženky pro Nastavení, rozdělené na aktivní
 * a archivované, s počty použití.
 */
export async function getTagsPageData(walletId: string): Promise<TagsPageData> {
  await requireWalletAccess(walletId);

  const records = await prisma.tag.findMany({
    where: { walletId },
    select: {
      id: true,
      name: true,
      color: true,
      archivedAt: true,
      _count: { select: { transactions: true } },
    },
  });

  const tags = sortByCzechName(
    records.map((record): Tag => ({
      id: record.id,
      name: record.name,
      color: record.color,
      archived: record.archivedAt !== null,
      // Rozpracované importy nepočítáme, při smazání se štítek z nich odebere.
      usage: {
        transactions: record._count.transactions,
        total: record._count.transactions,
      },
    })),
    (tag) => tag.name,
  );

  return {
    tags: tags.filter((tag) => !tag.archived),
    archivedTags: tags.filter((tag) => tag.archived),
  };
}
