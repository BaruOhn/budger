import { roundMoneyAmount } from "@/lib/amount";
import { addsToWallet, parseTransactionKind } from "@/lib/transaction-type";

export interface WalletTypeTotal {
  walletId: string;
  // `income`, `expense`, `deposit` nebo `withdrawal`.
  type: string;
  amount: number;
}

/**
 * Spočítá ze součtů podle typu volné peníze každé peněženky: příjmy
 * a výběry ze spoření minus výdaje a vklady do spoření.
 *
 * Vklady odečítáme, protože odložené peníze uživatel nechce utrácet.
 *
 * @returns mapu podle ID peněženky; peněženka bez transakcí i bez
 *   počátečního zůstatku v ní chybí.
 */
export function sumWalletBalances(
  totals: WalletTypeTotal[],
  openingBalances: ReadonlyMap<string, number> = new Map(),
): Map<string, number> {
  const balances = new Map<string, number>(openingBalances);

  for (const { walletId, type, amount } of totals) {
    const signedAmount = addsToWallet(parseTransactionKind(type))
      ? amount
      : -amount;

    balances.set(
      walletId,
      roundMoneyAmount((balances.get(walletId) ?? 0) + signedAmount),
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
