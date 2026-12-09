import { cache } from "react";

import { toAvatarColors, type AvatarColors } from "@/lib/avatarColors";
import { prisma } from "@/lib/prisma";
import { formatUserName } from "@/lib/userName";

/*
 * Autor záznamu (NEW-8 S4, rozhodnutí 31): ve sdílené peněžence má
 * transakce, vklad i pravidelná platba malý avatar toho, kdo ji
 * přidal. V peněžence jen pro jednoho člověka se autor neposílá
 * (byl by to vždy on sám).
 */
export interface RecordAuthor {
  // ID autora – podle něj filtr podle člena (NEW-8 S6).
  userId: string;
  name: string | null;
  email: string | null;
  avatarColors: AvatarColors | null;
}

// Výběr autora v dotazech Prismy: `createdBy: RECORD_AUTHOR_SELECT`.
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
  email: string | null;
  avatarColor: string | null;
  avatarTextColor: string | null;
};

/**
 * Autor pro zobrazení, nebo null: v nesdílené peněžence a u záznamu,
 * jehož autor smazal účet.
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

/**
 * Má peněženka víc členů než jednoho? V jednom požadavku se zjistí
 * jen jednou (React `cache`), i když se ptá víc dotazů stránky.
 */
export const isWalletShared = cache(async (walletId: string) => {
  const memberCount = await prisma.walletMember.count({ where: { walletId } });

  return memberCount > 1;
});
