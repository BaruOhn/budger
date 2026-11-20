import type { Prisma } from "@prisma/client";

/*
 * Řádky importu existují jen u rozpracovaných importů (po potvrzení
 * se mažou). Nepočítají se proto jako „použití“ kategorie ani štítku:
 * při jejich smazání, archivaci nebo změně typu se z řádků jen odeberou
 * a uživatel při kontrole importu vybere jiné.
 *
 * `categoryId` a `tagIds` nejsou databázové relace, takže se úklid
 * dělá v kódu. Potvrzení importu kategorie i štítky stejně znovu ověřuje.
 */

export async function removeCategoryFromImportRows(
  tx: Prisma.TransactionClient,
  walletId: string,
  categoryId: string,
): Promise<void> {
  await tx.transactionImportRow.updateMany({
    where: { categoryId, import: { walletId } },

    data: { categoryId: null },
  });
}

export async function removeTagFromImportRows(
  tx: Prisma.TransactionClient,
  walletId: string,
  tagId: string,
): Promise<void> {
  const rows = await tx.transactionImportRow.findMany({
    where: { tagIds: { has: tagId }, import: { walletId } },

    select: { id: true, tagIds: true },
  });

  // Jeden dotaz na každou výslednou kombinaci štítků, ne na řádek.
  for (const { tagIds, rowIds } of groupRowsByTagIdsWithout(rows, tagId)) {
    await tx.transactionImportRow.updateMany({
      where: { id: { in: rowIds } },

      data: { tagIds },
    });
  }
}

/**
 * Seskupí řádky podle štítků, které jim zbudou po odebrání `tagId`.
 *
 * Prisma neumí hromadně odebrat prvek z pole, ale řádky mívají jen
 * několik různých kombinací štítků – stačí tedy jeden `updateMany`
 * na kombinaci.
 */
export function groupRowsByTagIdsWithout(
  rows: readonly { id: string; tagIds: readonly string[] }[],
  tagId: string,
): { tagIds: string[]; rowIds: string[] }[] {
  const groups = new Map<string, { tagIds: string[]; rowIds: string[] }>();

  for (const row of rows) {
    const tagIds = row.tagIds.filter((id) => id !== tagId);

    const key = JSON.stringify(tagIds);

    const group = groups.get(key) ?? { tagIds, rowIds: [] };

    group.rowIds.push(row.id);

    groups.set(key, group);
  }

  return [...groups.values()];
}
