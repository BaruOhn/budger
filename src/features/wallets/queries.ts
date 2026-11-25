import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/decimal";

import { requireUserId } from "@/lib/auth-utils";

import { ensureUserRecurringTransactionsCurrent } from "../recurring-transactions/ensureUserRecurringTransactionsCurrent";

import { sumWalletBalances } from "./balance";

import type { WalletData } from "./types";

/**
 * Peněženky přihlášeného uživatele včetně zůstatků.
 *
 * Zůstatek počítá databáze (SUM podle peněženky a typu transakce),
 * takže se do aplikace přenese nejvýš jeden řádek za každý typ
 * transakce (příjmy, výdaje, vklady, výběry), ne všechny transakce.
 */
export async function getWallets(): Promise<WalletData[]> {
  const userId = await requireUserId();

  // Zůstatky musí zahrnovat i dnes splatné pravidelné platby.
  await ensureUserRecurringTransactionsCurrent(userId);

  const [wallets, totals] = await Promise.all([
    prisma.wallet.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, color: true },
    }),

    prisma.transaction.groupBy({
      by: ["walletId", "type"],
      where: { wallet: { userId } },
      _sum: { amount: true },
    }),
  ]);

  const balances = sumWalletBalances(
    totals.map((total) => ({
      walletId: total.walletId,
      type: total.type,
      amount: toNumber(total._sum.amount),
    })),
  );

  return wallets.map((wallet) => ({
    ...wallet,
    balance: balances.get(wallet.id) ?? 0,
  }));
}
