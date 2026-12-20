"use server";

import { revalidatePath } from "next/cache";

import { ActionError, runAction } from "@/lib/action-result";

import { prisma } from "@/lib/prisma";

import { requireWalletAccess } from "@/lib/auth-utils";

import {
  isDashboardCardId,
  parseHiddenDashboardCards,
} from "./dashboard-cards";

/**
 * „Zavřít“ na kartě novinek (NEW-8 S5): novinky do času `loadedAt`
 * (kdy je karta načetla) jsou přečtené. Co ostatní přidali potom,
 * ukáže karta příště. Čas z prohlížeče nesmí být v budoucnosti
 * (skryl by i budoucí novinky) ani posunout zpět, co už je přečtené.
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
 * Uloží, které karty se přihlášenému uživateli na Přehledu peněženky
 * nezobrazí (každý člen sdílené peněženky má svoje).
 */
export async function updateHiddenDashboardCards(
  walletId: string,
  hiddenCardIds: unknown,
) {
  return runAction(async () => {
    // Cizí nebo neexistující peněženka přesměruje na seznam peněženek.
    const { wallet, member } = await requireWalletAccess(walletId);

    const hiddenDashboardCards = parseHiddenDashboardCards(hiddenCardIds);

    if (!hiddenDashboardCards) {
      throw new ActionError("Neplatný výběr karet.");
    }

    // Skryté karty má každý člen sdílené peněženky svoje (NEW-8).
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
 * Skryje jednu kartu Přehledu přímo z ní (křížek na kartě První kroky,
 * UX2-6). Kartu přidá k ostatním skrytým – na rozdíl od nastavení karet
 * neposílá celý seznam, takže nepřepíše jiné volby. Vrátit ji jde
 * v nastavení peněženky.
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
