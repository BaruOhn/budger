import { redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "@/auth";
import { ensureUserRecurringTransactionsCurrent } from "@/features/recurring-transactions/ensure-user-recurring-transactions-current";
import { prisma } from "@/lib/prisma";

/*
 * Funkce obalujeme do `cache()`, protože je během jednoho požadavku volá
 * layout, hlavička i dotazy stránky.
 *
 * Varianty `require…` přesměrují, proto je používáme jen pro stránky
 * a server actions (API routy mají vlastní v `api-route.ts`).
 */

/** Vrátí ID přihlášeného uživatele, nebo `null`. */
export const getCurrentUserId = cache(async (): Promise<string | null> => {
  const session = await auth();

  return session?.user?.id ?? null;
});

/**
 * Vrátí peněženku přihlášeného uživatele a jeho roli v ní.
 *
 * Před návratem doplníme splatné pravidelné platby, aby stránka i akce
 * pracovaly s aktuálním zůstatkem.
 *
 * @returns `null`, pokud uživatel není přihlášen nebo k peněžence nemá přístup.
 */
export const findWalletAccess = cache(async (walletId: string) => {
  const userId = await getCurrentUserId();

  if (!userId) {
    return null;
  }

  /*
   * Členství ověřujeme před doplněním plateb, aby cizí ID peněženky
   * nespustilo zápis do cizí peněženky.
   */
  const membership = await prisma.walletMember.findUnique({
    where: { walletId_userId: { walletId, userId } },
    include: { wallet: true },
  });

  if (!membership) {
    return null;
  }

  await ensureUserRecurringTransactionsCurrent(userId);

  const { wallet, ...member } = membership;

  return { userId, wallet, role: member.role, member };
});

/** Vrátí ID přihlášeného uživatele; nepřihlášeného přesměruje na přihlášení. */
export const requireUserId = cache(async (): Promise<string> => {
  const userId = await getCurrentUserId();

  if (!userId) {
    redirect("/login");
  }

  return userId;
});

/**
 * Vrátí peněženku přihlášeného uživatele a jeho roli v ní.
 *
 * Nepřihlášeného uživatele přesměruje na přihlášení, z cizí peněženky do
 * jeho vlastní.
 */
export const requireWalletAccess = cache(async (walletId: string) => {
  await requireUserId();

  const access = await findWalletAccess(walletId);

  if (!access) {
    redirect("/");
  }

  return access;
});
