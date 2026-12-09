import { prisma } from "@/lib/prisma";

/*
 * Naposledy otevřená peněženka (rozhodnutí 16). Ukládá se v databázi,
 * takže platí na všech zařízeních; při smazání peněženky se sloupec
 * vyprázdní (cizí klíč s ON DELETE SET NULL).
 */

/**
 * Zapamatuje si peněženku, kterou uživatel právě otevřel. Zapisuje se
 * jen při změně peněženky – běžné procházení stránek nic nemění.
 */
export async function rememberLastWallet(
  userId: string,
  walletId: string,
): Promise<void> {
  await prisma.user.updateMany({
    where: {
      id: userId,

      // „not“ samo nepropustí NULL, proto i podmínka na prázdnou hodnotu.
      OR: [{ lastWalletId: null }, { lastWalletId: { not: walletId } }],
    },

    data: { lastWalletId: walletId },
  });
}

/**
 * Peněženka, do které uživatel přijde po přihlášení: naposledy
 * otevřená, jinak nejstarší. `null`, když žádnou nemá.
 *
 * Naposledy otevřená platí, jen když je uživatel pořád jejím členem
 * (NEW-8). Po odebrání ze sdílené peněženky by jinak `/` vedlo do
 * peněženky, odkud kontrola přístupu přesměruje zpět na `/` – smyčka.
 */
export async function findHomeWalletId(userId: string): Promise<string | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { lastWalletId: true },
  });

  if (user?.lastWalletId) {
    const lastMembership = await prisma.walletMember.findUnique({
      where: { walletId_userId: { walletId: user.lastWalletId, userId } },
      select: { walletId: true },
    });

    if (lastMembership) {
      return lastMembership.walletId;
    }
  }

  const firstWallet = await prisma.wallet.findFirst({
    where: { members: { some: { userId } } },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });

  return firstWallet?.id ?? null;
}
