import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth-utils";

import type { UserProfileData } from "./types";
import type { UserMenuUser } from "@/components/ui/UserMenu";

export async function getUserProfile(): Promise<UserProfileData> {
  const userId = await requireUserId();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true, createdAt: true },
  });

  if (!user) {
    throw new Error("Uživatel nenalezen.");
  }

  /*
   * Prisma ukládá celé jméno do jednoho sloupce.
   * První část používáme jako jméno a zbytek
   * jako příjmení.
   */
  const normalizedName = user.name?.trim().replace(/\s+/g, " ") ?? "";

  const nameParts = normalizedName ? normalizedName.split(" ") : [];

  const firstName = nameParts.shift() ?? "";

  const lastName = nameParts.join(" ");

  return {
    firstName,
    lastName,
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
    select: { name: true, email: true },
  });

  return { name: user?.name?.trim() || null, email: user?.email ?? null };
}
