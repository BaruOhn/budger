import { roundMoneyAmount } from "@/lib/amount";
import type { TypeTotal } from "@/lib/transaction-totals";
import { addsToWallet, parseTransactionKind } from "@/lib/transaction-type";

interface WalletTypeTotal extends TypeTotal {
  walletId: string;
}

/**
 * Spočítá ze součtů podle typu volné peníze peněženky: počáteční zůstatek,
 * příjmy a výběry ze spoření minus výdaje a vklady do spoření.
 *
 * Vklady odečítáme, protože odložené peníze uživatel nechce utrácet.
 */
export function sumWalletBalance(
  totals: readonly TypeTotal[],
  openingBalance = 0,
): number {
  return totals.reduce(
    (balance, { type, amount }) =>
      roundMoneyAmount(
        balance + (addsToWallet(parseTransactionKind(type)) ? amount : -amount),
      ),
    openingBalance,
  );
}

/**
 * Spočítá volné peníze více peněženek najednou, každé stejně jako
 * `sumWalletBalance`.
 *
 * @returns mapu podle ID peněženky; peněženka bez transakcí i bez
 *   počátečního zůstatku v ní chybí.
 */
export function sumWalletBalances(
  totals: readonly WalletTypeTotal[],
  openingBalances: ReadonlyMap<string, number> = new Map(),
): Map<string, number> {
  const balances = new Map<string, number>(openingBalances);

  for (const total of totals) {
    balances.set(
      total.walletId,
      sumWalletBalance([total], balances.get(total.walletId)),
    );
  }

  return balances;
}

/**
 * Vrátí počáteční zůstatek, se kterým bude zůstatek peněženky odpovídat
 * zůstatku v bance.
 */
export function openingBalanceForBankBalance(
  bankBalance: number,
  transactionsBalance: number,
): number {
  const opening = roundMoneyAmount(bankBalance - transactionsBalance);

  // Bez záporné nuly („-0“) v databázi.
  return opening === 0 ? 0 : opening;
}
