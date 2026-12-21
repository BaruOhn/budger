import { ActionError } from "@/lib/action-result";
import { findWalletAccess } from "@/lib/auth-utils";

/*
 * Člen sdílené peněženky čte a zapisuje všechna data. Jen vlastník mění
 * název, barvu a počáteční zůstatek, maže peněženku a spravuje členy.
 */

export const WALLET_NOT_FOUND_MESSAGE = "Peněženka nebyla nalezena.";

export const OWNER_ONLY_MESSAGE = "Tohle může změnit jen vlastník peněženky.";

/*
 * Podmínku přidáváme přímo do zápisu, aby platila i při souběžném
 * předání vlastnictví mezi kontrolou a zápisem.
 */
export const ownedBy = (userId: string) => ({
  members: { some: { userId, role: "OWNER" as const } },
});

/**
 * Ověří, že přihlášený uživatel peněženku vlastní, a vrátí jeho přístup.
 *
 * Na cizí peněženku hlásíme „nebyla nalezena“, aby nešlo zjistit, které
 * peněženky existují. Člen dostane srozumitelnou hlášku.
 *
 * @throws {ActionError} když uživatel peněženku nevidí nebo není vlastník.
 */
export async function requireWalletOwner(walletId: string) {
  const access = await findWalletAccess(walletId);

  if (!access) {
    throw new ActionError(WALLET_NOT_FOUND_MESSAGE);
  }

  if (access.role !== "OWNER") {
    throw new ActionError(OWNER_ONLY_MESSAGE);
  }

  return access;
}
