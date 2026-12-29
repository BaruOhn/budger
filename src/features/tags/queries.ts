import { requireWalletAccess } from "@/lib/auth-utils";
import { sortByCzechName } from "@/lib/czech-sort";
import { prisma } from "@/lib/prisma";

import type { Tag, TagOption, TagsPageData } from "./types";

/**
 * Převede štítky z databáze na možnosti k zobrazení, seřazené podle české
 * abecedy.
 */
export function toTagOptions(
  records: readonly {
    id: string;
    name: string;
    color: string;
    archivedAt: Date | null;
  }[],
): TagOption[] {
  return sortByCzechName(
    records.map((record) => ({
      id: record.id,
      name: record.name,
      color: record.color,
      archived: record.archivedAt !== null,
    })),
    (tag) => tag.name,
  );
}

/**
 * Načte štítky peněženky pro výběr. Přístup k peněžence ověřuje volající.
 *
 * Archivované vracíme taky: okna je ukážou, jen když je upravovaný záznam
 * už má.
 */
export async function getTagOptions(walletId: string): Promise<TagOption[]> {
  const records = await prisma.tag.findMany({
    where: { walletId },
    select: { id: true, name: true, color: true, archivedAt: true },
  });

  return toTagOptions(records);
}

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
      // Rozpracované importy nepočítáme, při smazání štítek z nich odebereme.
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
