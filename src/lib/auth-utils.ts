import { cache } from "react";

import { auth } from "@/auth";

import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";

import { ensureUserRecurringTransactionsCurrent } from "@/features/recurring-transactions/ensure-user-recurring-transactions-current";

/*
 * Všechny funkce jsou obalené Reactím cache(): při vykreslení jedné
 * stránky je volá layout, hlavička i dotaz stránky, ale skutečně
 * se provedou jen jednou. Paměť platí pouze pro jeden požadavek,
 * takže se data mezi uživateli ani požadavky nesdílí.
 *
 * Funkce get… / find… jen zjišťují a vrací null. Funkce require…
 * jsou pro stránky a server actions: místo null přesměrují. API routy
 * používají vlastní varianty z api-route.ts, které vrací HTTP chybu.
 */

/**
 * Vrátí ID přihlášeného uživatele, nebo null.
 */
export const getCurrentUserId = cache(async (): Promise<string | null> => {
  const session = await auth();

  return session?.user?.id ?? null;
});

/**
 * Vrátí peněženku, ke které má přihlášený uživatel přístup (je jejím
 * vlastníkem nebo členem, NEW-8), s jeho rolí a členstvím. Null, pokud
 * uživatel není přihlášen nebo peněženka neexistuje či k ní přístup
 * nemá. Před návratem zajistí aktuální pravidelné transakce.
 */
export const findWalletAccess = cache(async (walletId: string) => {
  const userId = await getCurrentUserId();

  if (!userId) {
    return null;
  }

  /*
   * Nejprve ověříme členství.
   * Cizí uživatel nesmí přes libovolné walletId
   * spouštět synchronizaci jiné peněženky.
   */
  const membership = await prisma.walletMember.findUnique({
    where: { walletId_userId: { walletId, userId } },
    include: { wallet: true },
  });

  if (!membership) {
    return null;
  }

  /*
   * Funkce se dokončí před pokračováním
   * query nebo action, která si vyžádala
   * přístup k peněžence.
   */
  await ensureUserRecurringTransactionsCurrent(userId);

  const { wallet, ...member } = membership;

  return { userId, wallet, role: member.role, member };
});

/**
 * Získá ID aktuálně přihlášeného uživatele.
 * Pokud uživatel není přihlášen, přesměruje
 * ho na přihlášení.
 */
export const requireUserId = cache(async (): Promise<string> => {
  const userId = await getCurrentUserId();

  if (!userId) {
    redirect("/login");
  }

  return userId;
});

/**
 * Ověří přístup k peněžence (vlastník nebo člen). Nepřihlášeného
 * uživatele přesměruje na přihlášení, z cizí peněženky do jeho vlastní.
 */
export const requireWalletAccess = cache(async (walletId: string) => {
  await requireUserId();

  const access = await findWalletAccess(walletId);

  if (!access) {
    redirect("/");
  }

  return access;
});
