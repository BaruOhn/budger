import { revalidatePath } from "next/cache";

/*
 * Stránky aplikace se kvůli přihlášení vykreslují pro každý požadavek
 * znovu a Next.js po revalidaci v server action zahodí celou klientskou
 * mezipaměť stránek. Jednotlivé cesty proto nevyjmenováváme: změna
 * transakce se týká Přehledu, rozpočtů, spoření i historie a seznam by
 * se snadno rozešel se skutečností.
 */

/** Po změně dat peněženky obnoví všechny její stránky, včetně zůstatku v hlavičce. */
export function revalidateWallet(walletId: string): void {
  revalidatePath(`/${walletId}`, "layout");
}

/**
 * Po změně, která je vidět mimo jednu peněženku (seznam peněženek,
 * přepínač, jméno a avatar v menu), obnoví všechny stránky aplikace.
 */
export function revalidateApp(): void {
  revalidatePath("/", "layout");
}
