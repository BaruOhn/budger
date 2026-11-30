"use server";

import { revalidatePath } from "next/cache";

import { ActionError, runAction } from "@/lib/action-result";

import { prisma } from "@/lib/prisma";

import { requireWalletAccess } from "@/lib/auth-utils";

import { parseHiddenDashboardCards } from "./dashboardCards";

/**
 * Uloží, které karty se na Přehledu peněženky nezobrazí.
 */
export async function updateHiddenDashboardCards(
  walletId: string,
  hiddenCardIds: unknown,
) {
  return runAction(async () => {
    // Cizí nebo neexistující peněženka přesměruje na seznam peněženek.
    const { wallet } = await requireWalletAccess(walletId);

    const hiddenDashboardCards = parseHiddenDashboardCards(hiddenCardIds);

    if (!hiddenDashboardCards) {
      throw new ActionError("Neplatný výběr karet.");
    }

    await prisma.wallet.update({
      where: { id: wallet.id },
      data: { hiddenDashboardCards },
    });

    revalidatePath(`/${wallet.id}`);
    revalidatePath(`/${wallet.id}/nastaveni/prehled`);
  });
}
