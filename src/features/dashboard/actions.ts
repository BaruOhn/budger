"use server";

import { revalidatePath } from "next/cache";

import { ActionError, runAction } from "@/lib/action-result";
import { requireWalletAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";

import {
  isDashboardCardId,
  parseHiddenDashboardCards,
} from "./dashboard-cards";

/**
 * Označí novinky do času `loadedAt`, kdy je karta načetla, jako přečtené.
 *
 * Co ostatní přidali potom, ukáže karta příště. Čas z prohlížeče omezíme
 * na současnost (budoucí by skryl i pozdější novinky) a přečtené zpět
 * neposuneme.
 */
export async function markWalletNewsSeen(walletId: string, loadedAt: string) {
  return runAction(async () => {
    const { wallet, member } = await requireWalletAccess(walletId);
    const seenUntil = new Date(loadedAt);

    if (typeof loadedAt !== "string" || Number.isNaN(seenUntil.getTime())) {
      throw new ActionError("Neplatný čas novinek.");
    }

    const now = new Date();

    await prisma.walletMember.updateMany({
      where: {
        walletId: wallet.id,
        userId: member.userId,
        OR: [{ seenUntil: null }, { seenUntil: { lt: seenUntil } }],
      },
      data: { seenUntil: seenUntil > now ? now : seenUntil },
    });

    revalidatePath(`/${wallet.id}`);
  });
}

/**
 * Uloží, které karty se přihlášenému uživateli na Přehledu nezobrazí.
 * Každý člen sdílené peněženky má vlastní výběr.
 */
export async function updateHiddenDashboardCards(
  walletId: string,
  hiddenCardIds: unknown,
) {
  return runAction(async () => {
    const { wallet, member } = await requireWalletAccess(walletId);
    const hiddenDashboardCards = parseHiddenDashboardCards(hiddenCardIds);

    if (!hiddenDashboardCards) {
      throw new ActionError("Neplatný výběr karet.");
    }

    await prisma.walletMember.update({
      where: {
        walletId_userId: { walletId: wallet.id, userId: member.userId },
      },
      data: { hiddenDashboardCards },
    });

    revalidatePath(`/${wallet.id}`);
    revalidatePath(`/${wallet.id}/nastaveni`);
  });
}

/**
 * Skryje jednu kartu Přehledu přímo z ní, např. křížkem u Prvních kroků.
 *
 * Kartu přidáme ke skrytým, místo abychom posílali celý seznam, takže
 * nepřepíšeme jiné volby. Vrátit ji jde v nastavení peněženky.
 */
export async function hideDashboardCard(walletId: string, cardId: unknown) {
  return runAction(async () => {
    const { wallet, member } = await requireWalletAccess(walletId);

    if (!isDashboardCardId(cardId)) {
      throw new ActionError("Neznámá karta.");
    }

    if (!member.hiddenDashboardCards.includes(cardId)) {
      await prisma.walletMember.update({
        where: {
          walletId_userId: { walletId: wallet.id, userId: member.userId },
        },
        data: { hiddenDashboardCards: { push: cardId } },
      });
    }

    revalidatePath(`/${wallet.id}`);
    revalidatePath(`/${wallet.id}/nastaveni`);
  });
}
