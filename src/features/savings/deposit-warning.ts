import { roundMoneyAmount } from "@/lib/amount";

/**
 * Kolik volných peněz je k dispozici pro vklad. Při úpravě vkladu se
 * jeho původní částka vrací mezi volné peníze – zůstatek peněženky
 * ji už odečtenou má.
 */
export function availableForDeposit(
  walletBalance: number,
  editedDepositAmount = 0,
): number {
  return roundMoneyAmount(walletBalance + editedDepositAmount);
}

/**
 * Zda vklad převyšuje volné peníze peněženky. Vklad se přesto smí
 * uložit (uživatel může vkládat peníze, které nezapsal, např. hotovost,
 * nebo nemá nastavený počáteční zůstatek, WAL-1) – okno jen upozorní,
 * že je dobré je nejdřív zapsat jako příjem.
 */
export function depositExceedsAvailable(
  amount: number | null,
  available: number,
): boolean {
  return amount !== null && amount > 0 && amount > available;
}
