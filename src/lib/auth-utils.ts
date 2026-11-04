import { cache } from "react";

import { auth } from "@/auth";

import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";

import { ensureUserRecurringTransactionsCurrent } from "@/features/recurring-transactions/ensureUserRecurringTransactionsCurrent";

/*
 * Obě funkce jsou obalené Reactím cache(): při vykreslení jedné
 * stránky je volá layout, hlavička i dotaz stránky, ale skutečně
 * se provedou jen jednou. Paměť platí pouze pro jeden požadavek,
 * takže se data mezi uživateli ani požadavky nesdílí.
 */

/**
 * Získá ID aktuálně přihlášeného uživatele.
 * Pokud uživatel není přihlášen, přesměruje
 * ho na přihlášení.
 */
export const requireUserId = cache(async (): Promise<string> => {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  return session.user.id;
});

/**
 * Ověří vlastnictví peněženky a před návratem
 * zajistí aktuální pravidelné transakce uživatele.
 */
export const requireWalletAccess = cache(async (walletId: string) => {
  const userId = await requireUserId();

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
    redirect("/penezenky");
  }

  /*
   * Funkce se dokončí před pokračováním
   * query nebo action, která si vyžádala
   * přístup k peněžence.
   */
  await ensureUserRecurringTransactionsCurrent(userId);

  return { userId, wallet };
});
