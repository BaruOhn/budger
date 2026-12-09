import { ActionError } from "@/lib/action-result";
import { findWalletAccess } from "@/lib/auth-utils";

/*
 * Pravidla rolí ve sdílené peněžence (NEW-8, rozhodnutí 31): člen čte
 * a zapisuje všechna data, jen vlastník mění Nastavení › Obecné (název,
 * barvu, počáteční zůstatek, smazání) a spravuje členy.
 */

export const WALLET_NOT_FOUND_MESSAGE = "Peněženka nebyla nalezena.";

export const OWNER_ONLY_MESSAGE = "Tohle může změnit jen vlastník peněženky.";

/*
 * Podmínka „peněženka, které je uživatel vlastníkem“ pro zápisy do
 * databáze. Drží pravidlo i při souběžném předání vlastnictví mezi
 * kontrolou a zápisem.
 */
export const ownedBy = (userId: string) => ({
  members: { some: { userId, role: "OWNER" as const } },
});

/**
 * Přístup vlastníka pro server actions. Cizí peněženka hlásí „nebyla
 * nalezena“ (nejde tak zjistit, které peněženky existují), člen
 * srozumitelnou hlášku, že akce patří vlastníkovi.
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
