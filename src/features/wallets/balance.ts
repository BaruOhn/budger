import { roundMoneyAmount } from "@/lib/amount";

import { addsToWallet, parseTransactionKind } from "@/lib/transaction-type";

export interface WalletTypeTotal {
  walletId: string;

  // Typ transakce: "income", "expense", "deposit" nebo "withdrawal".
  type: string;

  // Součet částek transakcí daného typu v peněžence.
  amount: number;
}

/**
 * Ze součtů podle typu spočítá volné peníze každé peněženky:
 * příjmy a výběry ze spoření minus výdaje a vklady do spoření
 * (odložené peníze uživatel nechce utrácet, rozhodnutí 2).
 *
 * Zůstatek začíná počátečním zůstatkem peněženky (WAL-1), pokud je
 * v `openingBalances`. Peněženka bez transakcí i bez počátečního
 * zůstatku v mapě chybí.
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
 * Počáteční zůstatek, se kterým bude zůstatek peněženky odpovídat
 * zůstatku v bance (WAL-1a): zůstatek v bance minus to, co k zůstatku
 * přidávají zapsané transakce.
 */
export function openingBalanceForBankBalance(
  bankBalance: number,
  transactionsBalance: number,
): number {
  const opening = roundMoneyAmount(bankBalance - transactionsBalance);

  // Bez záporné nuly (−0) v databázi.
  return opening === 0 ? 0 : opening;
}
