import { prisma } from "@/lib/prisma";

/*
 * Naposledy otevřenou peněženku ukládáme do databáze, takže platí na
 * všech zařízeních. Po smazání peněženky ji databáze vyprázdní
 * (`ON DELETE SET NULL`).
 */

/**
 * Zapamatuje si peněženku, kterou uživatel právě otevřel.
 *
 * Zapisujeme jen při změně peněženky, běžné procházení stránek databázi
 * nezatěžuje.
 */
export async function rememberLastWallet(
  userId: string,
  walletId: string,
): Promise<void> {
  await prisma.user.updateMany({
    where: {
      id: userId,
      // `not` samo nepropustí NULL, proto i podmínka na prázdnou hodnotu.
      OR: [{ lastWalletId: null }, { lastWalletId: { not: walletId } }],
    },
    data: { lastWalletId: walletId },
  });
}

/**
 * Vrátí peněženku, do které uživatel přijde po přihlášení: naposledy
 * otevřenou, jinak nejstarší.
 *
 * Naposledy otevřená platí, jen když je uživatel pořád jejím členem.
 * Po odebrání ze sdílené peněženky by jinak `/` vedlo do peněženky,
 * odkud by ho kontrola přístupu poslala zpět na `/`, a vznikla by smyčka.
 *
 * @returns `null`, když uživatel žádnou peněženku nemá.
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
