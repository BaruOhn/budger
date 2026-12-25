import { roundMoneyAmount } from "@/lib/amount";

/**
 * Vrátí, kolik volných peněz je k dispozici pro vklad. Při úpravě vkladu
 * vracíme jeho původní částku mezi volné peníze, zůstatek peněženky ji
 * už má odečtenou.
 */
export function availableForDeposit(
  walletBalance: number,
  editedDepositAmount = 0,
): number {
  return roundMoneyAmount(walletBalance + editedDepositAmount);
}

/**
 * Zjistí, jestli vklad převyšuje volné peníze peněženky.
 *
 * Uložit ho jde i tak, uživatel může vkládat nezapsané peníze, např.
 * hotovost, nebo nemít nastavený počáteční zůstatek. Okno jen upozorní,
 * že je dobré je nejdřív zapsat jako příjem.
 */
export function depositExceedsAvailable(
  amount: number | null,
  available: number,
): boolean {
  return amount !== null && amount > 0 && amount > available;
}
