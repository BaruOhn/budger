import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth-utils";
import { formatUserName } from "@/lib/userName";

import type { UserProfileData } from "./types";
import type { UserMenuUser } from "@/components/ui/UserMenu";

export async function getUserProfile(): Promise<UserProfileData> {
  const userId = await requireUserId();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { firstName: true, lastName: true, email: true, createdAt: true },
  });

  if (!user) {
    throw new Error("Uživatel nenalezen.");
  }

  // Jméno a příjmení mají vlastní sloupce (MOD1d), obě jsou volitelné.
  return {
    firstName: user.firstName ?? "",
    lastName: user.lastName ?? "",
    email: user.email ?? "",
    memberSince: user.createdAt.toISOString(),
  };
}

/**
 * Jméno a e-mail pro uživatelské menu. Čte se z databáze,
 * aby se po úpravě profilu hned ukázalo nové jméno.
 */
export async function getUserMenuData(): Promise<UserMenuUser> {
  const userId = await requireUserId();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { firstName: true, lastName: true, email: true },
  });

  return {
    name: user ? formatUserName(user) : null,
    email: user?.email ?? null,
  };
}
