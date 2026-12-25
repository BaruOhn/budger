import { toNumber } from "@/lib/decimal";
import { prisma } from "@/lib/prisma";

import { sumWalletBalances } from "./balance";
import type { WalletData } from "./types";

/**
 * Vrátí vlastní i sdílené peněženky uživatele se zůstatky pro přepínač
 * v menu.
 *
 * Pravidelné platby negenerujeme, to už v témže požadavku udělal
 * `requireWalletAccess`. Součty počítá databáze, takže z ní přijde
 * nejvýš jeden řádek za peněženku a typ transakce.
 */
export async function getWalletsWithBalances(
  userId: string,
): Promise<WalletData[]> {
  const [wallets, totals] = await Promise.all([
    prisma.wallet.findMany({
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

  // Počáteční zůstatek je typu `Decimal`, který do prohlížeče nepošleme; je už v zůstatku.
  return wallets.map(({ id, name, color, _count }) => ({
    id,
    name,
    color,
    balance: balances.get(id) ?? 0,
    isShared: _count.members > 1,
  }));
}
