import { cache } from "react";

import { toAvatarColors, type AvatarColors } from "@/lib/avatar-colors";
import { prisma } from "@/lib/prisma";
import { formatUserName } from "@/lib/user-name";

/**
 * Vrátí sloupce poslední úpravy záznamu. Autora úprava nemění, karta
 * novinek ale ukazuje, kdo záznam naposledy upravil.
 */
export function lastEditedBy(userId: string) {
  return { lastEditedById: userId, lastEditedAt: new Date() };
}

/** Autor transakce, vkladu nebo pravidelné platby ve sdílené peněžence. */
export interface RecordAuthor {
  // Potřebné pro filtr transakcí podle člena.
  userId: string;
  name: string | null;
  email: string;
  avatarColors: AvatarColors | null;
}

/** Sloupce autora pro dotaz Prismy: `createdBy: RECORD_AUTHOR_SELECT`. */
export const RECORD_AUTHOR_SELECT = {
  select: {
    id: true,
    firstName: true,
    lastName: true,
    email: true,
    avatarColor: true,
    avatarTextColor: true,
  },
} as const;

type AuthorRow = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string;
  avatarColor: string | null;
  avatarTextColor: string | null;
};

/**
 * Převede uživatele z dotazu na autora pro zobrazení.
 *
 * V peněžence jen pro jednoho člověka autora neposíláme.
 *
 * @returns `null` v nesdílené peněžence a u záznamu, jehož autor smazal účet.
 */
export function toRecordAuthor(
  user: AuthorRow | null,
  isShared: boolean,
): RecordAuthor | null {
  if (!user || !isShared) {
    return null;
  }

  return {
    userId: user.id,
    name: formatUserName(user),
    email: user.email,
    avatarColors: toAvatarColors(user.avatarColor, user.avatarTextColor),
  };
}

/** Zjistí, zda má peněženka víc než jednoho člena. */
export const isWalletShared = cache(async (walletId: string) => {
  const memberCount = await prisma.walletMember.count({ where: { walletId } });

  return memberCount > 1;
});
