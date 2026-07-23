import { prisma } from "@/lib/prisma";

import { requireWalletAccess } from "@/lib/auth-utils";

import type { Tag, TagsPageData } from "./types";

export async function getTagsPageData(walletId: string): Promise<TagsPageData> {
  await requireWalletAccess(walletId);

  const [tagsDb, importRowsDb] = await Promise.all([
    prisma.tag.findMany({
      where: {
        walletId,
      },

      orderBy: {
        name: "asc",
      },

      select: {
        id: true,

        name: true,

        color: true,

        archivedAt: true,

        _count: {
          select: {
            transactions: true,
          },
        },
      },
    }),

    /*
     * Importní tagIds nejsou databázová
     * relace, proto jejich použití
     * spočítáme samostatně.
     */
    prisma.transactionImportRow.findMany({
      where: {
        import: {
          walletId,
        },
      },

      select: {
        tagIds: true,
      },
    }),
  ]);

  const importUsageByTagId = new Map<string, number>();

  importRowsDb.forEach((row) => {
    /*
     * Jeden importní řádek započítáme
     * pro konkrétní štítek maximálně jednou.
     */
    const uniqueTagIds = new Set(row.tagIds);

    uniqueTagIds.forEach((tagId) => {
      importUsageByTagId.set(tagId, (importUsageByTagId.get(tagId) ?? 0) + 1);
    });
  });

  const allTags: Tag[] = tagsDb.map((tag) => {
    const transactions = tag._count.transactions;

    const importRows = importUsageByTagId.get(tag.id) ?? 0;

    return {
      id: tag.id,

      name: tag.name,

      color: tag.color,

      archived: tag.archivedAt !== null,

      usage: {
        transactions,

        importRows,

        total: transactions + importRows,
      },
    };
  });

  return {
    tags: allTags.filter((tag) => !tag.archived),

    archivedTags: allTags.filter((tag) => tag.archived),
  };
}
