import type { Prisma } from "@prisma/client";

import { ActionError } from "@/lib/action-result";

import type { TransactionType } from "@/lib/transaction-type";

/**
 * Kategorie, kterou chce akce použít, a typ záznamu,
 * ke kterému ji přiřazuje (transakce, plán, limit rozpočtu…).
 */
export interface CategoryUse {
  categoryId: string;
  type: TransactionType;
}

export interface UsableCategoryOptions {
  /**
   * Kategorie, které smějí zůstat, i když jsou archivované –
   * např. původní kategorie upravované transakce nebo kategorie,
   * která už v rozpočtu je. Nově přiřadit archivovanou nelze.
   */
  allowArchived?: ReadonlySet<string>;
}

export interface CategoryRecord {
  id: string;
  type: string;
  archivedAt: Date | null;
}

/**
 * Kontrola nad už načtenými kategoriemi (bez databáze, kvůli testům).
 */
export function assertCategoriesUsable(
  uses: readonly CategoryUse[],
  categories: readonly CategoryRecord[],
  { allowArchived = new Set<string>() }: UsableCategoryOptions = {},
): void {
  const categoryById = new Map(
    categories.map((category) => [category.id, category]),
  );

  for (const use of uses) {
    const category = categoryById.get(use.categoryId);

    if (!category) {
      throw new ActionError(
        "Vybraná kategorie neexistuje nebo nepatří do této peněženky.",
      );
    }

    if (category.type !== use.type) {
      throw new ActionError("Vybraná kategorie neodpovídá typu transakce.");
    }

    if (category.archivedAt !== null && !allowArchived.has(category.id)) {
      throw new ActionError("Archivovanou kategorii nelze nově použít.");
    }
  }
}

/**
 * Ověří, že kategorie lze použít, a do konce databázové transakce
 * je zamkne sdíleným zámkem (SELECT … FOR SHARE).
 *
 * Sdílený zámek si může vzít víc zápisů současně, ale archivace,
 * změna typu i smazání kategorie počkají, až zápis skončí (a pak
 * ho započítají do použití). Probíhá-li změna kategorie už teď,
 * počká naopak čtení a ověří až její výsledek.
 */
export async function requireUsableCategories(
  tx: Prisma.TransactionClient,
  walletId: string,
  uses: readonly CategoryUse[],
  options: UsableCategoryOptions = {},
): Promise<void> {
  if (uses.length === 0) {
    return;
  }

  // Seřazení: souběžné zápisy zamykají řádky ve stejném pořadí.
  const categoryIds = [...new Set(uses.map((use) => use.categoryId))].sort();

  // Prisma zámek FOR SHARE nepodporuje; hodnoty jdou jako parametry.
  const categories = await tx.$queryRaw<CategoryRecord[]>`
    SELECT "id", "type", "archivedAt" FROM "Category"
    WHERE "walletId" = ${walletId} AND "id" = ANY(${categoryIds})
    ORDER BY "id"
    FOR SHARE
  `;

  assertCategoriesUsable(uses, categories, options);
}
