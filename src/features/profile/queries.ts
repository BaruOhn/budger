import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth-utils";
import { toAvatarColors } from "@/lib/avatarColors";
import { formatUserName } from "@/lib/userName";

import type { UserProfileData } from "./types";
import type { UserMenuUser } from "@/components/ui/UserMenu";

export async function getUserProfile(): Promise<UserProfileData> {
  const userId = await requireUserId();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      firstName: true,
      lastName: true,
      email: true,
      createdAt: true,
      avatarColor: true,
      avatarTextColor: true,
    },
  });

  if (!user) {
    throw new Error("Uživatel nenalezen.");
  }

  // Vlastněné peněženky s dalšími členy – při smazání účtu přejdou na člena.
  const sharedOwnedWallets = await prisma.wallet.findMany({
    where: {
      AND: [
        { members: { some: { userId, role: "OWNER" } } },
        { members: { some: { role: "MEMBER" } } },
      ],
    },
    orderBy: { createdAt: "asc" },
    select: { name: true },
  });

  // Jméno a příjmení mají vlastní sloupce (MOD1d), obě jsou volitelné.
  return {
    firstName: user.firstName ?? "",
    lastName: user.lastName ?? "",
    email: user.email ?? "",
    memberSince: user.createdAt.toISOString(),
    avatarColors: toAvatarColors(user.avatarColor, user.avatarTextColor),
    sharedOwnedWalletNames: sharedOwnedWallets.map((wallet) => wallet.name),
  };
}

/**
 * Jméno, e-mail a barvy avatara pro uživatelské menu. Čte se
 * z databáze, aby se po úpravě profilu hned ukázaly nové údaje.
 */
export async function getUserMenuData(): Promise<UserMenuUser> {
  const userId = await requireUserId();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      firstName: true,
      lastName: true,
      email: true,
      avatarColor: true,
      avatarTextColor: true,
    },
  });

  return {
    name: user ? formatUserName(user) : null,
    email: user?.email ?? null,
    avatarColors: user
      ? toAvatarColors(user.avatarColor, user.avatarTextColor)
      : null,
  };
}
