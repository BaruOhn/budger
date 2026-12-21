import type { UserMenuUser } from "@/features/navigation/components/UserMenu";
import { requireUserId } from "@/lib/auth-utils";
import { toAvatarColors } from "@/lib/avatar-colors";
import { prisma } from "@/lib/prisma";
import { formatUserName } from "@/lib/user-name";

import type { UserProfileData } from "./types";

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

  // Okno smazání účtu vyjmenuje peněženky, které přejdou na jiného člena.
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

  return {
    firstName: user.firstName ?? "",
    lastName: user.lastName ?? "",
    email: user.email,
    memberSince: user.createdAt.toISOString(),
    avatarColors: toAvatarColors(user.avatarColor, user.avatarTextColor),
    sharedOwnedWalletNames: sharedOwnedWallets.map((wallet) => wallet.name),
  };
}

/**
 * Vrátí jméno, e-mail a barvy avatara pro uživatelské menu.
 *
 * Čteme je z databáze, ne ze session, aby se po úpravě profilu hned
 * ukázaly nové údaje.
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
