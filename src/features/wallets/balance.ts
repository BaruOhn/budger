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
 * Peněženka bez transakcí v mapě chybí.
 */
export function sumWalletBalances(
  totals: WalletTypeTotal[],
): Map<string, number> {
  const balances = new Map<string, number>();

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
