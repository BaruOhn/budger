import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/decimal";

import { sumWalletBalances } from "./balance";

import type { WalletData } from "./types";

/**
 * Peněženky uživatele (vlastní i sdílené) se zůstatky pro přepínač
 * v menu.
 *
 * Nevolá generování pravidelných plateb – to už v témže požadavku
 * provedl `requireWalletAccess`, takže zůstatky jsou aktuální.
 *
 * Zůstatek počítá databáze (SUM podle peněženky a typu transakce),
 * takže se do aplikace přenese nejvýš jeden řádek za každý typ
 * transakce (příjmy, výdaje, vklady, výběry), ne všechny transakce.
 */
export async function getWalletsWithBalances(
  userId: string,
): Promise<WalletData[]> {
  const [wallets, totals] = await Promise.all([
    prisma.wallet.findMany({
      // Vlastní i sdílené peněženky (NEW-8).
      where: { members: { some: { userId } } },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        color: true,
        openingBalance: true,
        _count: { select: { members: true } },
      },
    }),

    prisma.transaction.groupBy({
      by: ["walletId", "type"],
      where: { wallet: { members: { some: { userId } } } },
      _sum: { amount: true },
    }),
  ]);

  const balances = sumWalletBalances(
    totals.map((total) => ({
      walletId: total.walletId,
      type: total.type,
      amount: toNumber(total._sum.amount),
    })),
    new Map(
      wallets.map((wallet) => [wallet.id, toNumber(wallet.openingBalance)]),
    ),
  );

  // Počáteční zůstatek (Decimal) do prohlížeče nejde, je už v zůstatku.
  return wallets.map(({ id, name, color, _count }) => ({
    id,
    name,
    color,
    balance: balances.get(id) ?? 0,
    isShared: _count.members > 1,
  }));
}
