import { prisma } from "@/lib/prisma";

import { requireWalletAccess } from "@/lib/auth-utils";

import type { Tag, TagsPageData } from "./types";

export async function getTagsPageData(walletId: string): Promise<TagsPageData> {
  await requireWalletAccess(walletId);

  const tagsDb = await prisma.tag.findMany({
    where: { walletId },

    orderBy: { name: "asc" },

    select: {
      id: true,

      name: true,

      color: true,

      archivedAt: true,

      _count: { select: { transactions: true } },
    },
  });

  const allTags: Tag[] = tagsDb.map((tag) => {
    const transactions = tag._count.transactions;

    return {
      id: tag.id,

      name: tag.name,

      color: tag.color,

      archived: tag.archivedAt !== null,

      // Rozpracované importy se nepočítají (při smazání se štítek z nich odebere).
      usage: {
        transactions,

        total: transactions,
      },
    };
  });

  return {
    tags: allTags.filter((tag) => !tag.archived),

    archivedTags: allTags.filter((tag) => tag.archived),
  };
}
