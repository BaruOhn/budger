import { cache } from "react";

import { auth } from "@/auth";

import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";

import { ensureUserRecurringTransactionsCurrent } from "@/features/recurring-transactions/ensureUserRecurringTransactionsCurrent";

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
 * Vrátí peněženku přihlášeného uživatele, nebo null, pokud uživatel
 * není přihlášen nebo peněženka neexistuje či patří někomu jinému.
 * Před návratem zajistí aktuální pravidelné transakce uživatele.
 */
export const findWalletAccess = cache(async (walletId: string) => {
  const userId = await getCurrentUserId();

  if (!userId) {
    return null;
  }

  /*
   * Nejprve ověříme vlastnictví.
   * Cizí uživatel nesmí přes libovolné walletId
   * spouštět synchronizaci jiné peněženky.
   */
  const wallet = await prisma.wallet.findUnique({
    where: {
      id: walletId,

      userId,
    },
  });

  if (!wallet) {
    return null;
  }

  /*
   * Funkce se dokončí před pokračováním
   * query nebo action, která si vyžádala
   * přístup k peněžence.
   */
  await ensureUserRecurringTransactionsCurrent(userId);

  return { userId, wallet };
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
 * Ověří vlastnictví peněženky. Nepřihlášeného uživatele
 * přesměruje na přihlášení, cizí peněženku na jejich přehled.
 */
export const requireWalletAccess = cache(async (walletId: string) => {
  await requireUserId();

  const access = await findWalletAccess(walletId);

  if (!access) {
    redirect("/penezenky");
  }

  return access;
});
