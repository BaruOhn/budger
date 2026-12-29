import type { Prisma } from "@prisma/client";

import { ActionError } from "@/lib/action-result";

export interface UsableTagOptions {
  /*
   * Archivované štítky, které už má upravovaná transakce. Nově
   * přiřadit archivovaný nejde.
   */
  allowArchived?: ReadonlySet<string>;
}

export interface TagRecord {
  id: string;
  archivedAt: Date | null;
}

/**
 * Ověří už načtené štítky. Od databáze ji oddělujeme, aby šla otestovat.
 *
 * @throws {ActionError} když štítek neexistuje nebo je nově přiřazený
 *   archivovaný.
 */
export function assertTagsUsable(
  tagIds: readonly string[],
  tags: readonly TagRecord[],
  { allowArchived = new Set<string>() }: UsableTagOptions = {},
): void {
  const tagById = new Map(tags.map((tag) => [tag.id, tag]));

  for (const tagId of tagIds) {
    const tag = tagById.get(tagId);

    if (!tag) {
      throw new ActionError(
        "Jeden nebo více vybraných štítků neexistuje nebo nepatří do této peněženky.",
      );
    }

    if (tag.archivedAt !== null && !allowArchived.has(tag.id)) {
      throw new ActionError(
        "Archivovaný štítek nelze nově přiřadit k transakci.",
      );
    }
  }
}

/**
 * Ověří, že štítky lze přiřadit, a do konce databázové transakce je
 * zamkne sdíleným zámkem, aby mezitím neproběhla archivace ani smazání
 * štítku.
 *
 * @throws {ActionError} stejně jako `assertTagsUsable`.
 */
export async function requireUsableTags(
  tx: Prisma.TransactionClient,
  walletId: string,
  tagIds: readonly string[],
  options: UsableTagOptions = {},
): Promise<void> {
  if (tagIds.length === 0) {
    return;
  }

  // Souběžné zápisy zamykají řádky ve stejném pořadí, jinak hrozí uváznutí.
  const uniqueTagIds = [...new Set(tagIds)].sort();

  // Prisma zámek `FOR SHARE` nepodporuje, proto SQL; hodnoty jdou jako parametry.
  const tags = await tx.$queryRaw<TagRecord[]>`
    SELECT "id", "archivedAt" FROM "Tag"
    WHERE "walletId" = ${walletId} AND "id" = ANY(${uniqueTagIds})
    ORDER BY "id"
    FOR SHARE
  `;

  assertTagsUsable(uniqueTagIds, tags, options);
}
