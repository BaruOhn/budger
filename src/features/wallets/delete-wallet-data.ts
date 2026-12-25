import type { Prisma } from "@prisma/client";

/**
 * Smaže řádky, které brání smazání peněženky.
 *
 * Většinu dat peněženky odstraní databáze sama kaskádou. Tři tabulky
 * ale odkazují na kategorii s `onDelete: Restrict` a kaskáda z peněženky
 * by na nich skončila chybou cizího klíče. Proto je mažeme předem.
 *
 * Voláme ji uvnitř transakce těsně před smazáním peněženky (nebo
 * uživatele), aby při chybě nezůstala data smazaná jen napůl.
 *
 * @param wallets podmínka vybírající peněženky, např. jednu peněženku
 *   jejího vlastníka nebo všechny peněženky, které uživatel vlastní.
 */
export async function deleteWalletBlockingData(
  tx: Prisma.TransactionClient,
  wallets: Prisma.WalletWhereInput,
): Promise<void> {
  await tx.budgetCategoryLimit.deleteMany({
    where: { budget: { wallet: wallets } },
  });

  await tx.transaction.deleteMany({ where: { wallet: wallets } });

  await tx.recurringTransaction.deleteMany({ where: { wallet: wallets } });
}
