import type { Prisma } from "@prisma/client";

/**
 * Smaže řádky, které brání smazání peněženky.
 *
 * Většinu dat peněženky odstraní databáze sama kaskádou. Tři tabulky
 * ale odkazují na kategorii s `onDelete: Restrict` („kategorii nelze
 * smazat, dokud ji něco používá“), a kaskáda z peněženky by na nich
 * skončila chybou cizího klíče. Proto se mažou předem.
 *
 * Volat uvnitř transakce těsně před smazáním peněženky (nebo
 * uživatele), aby při chybě nezůstala data smazaná jen napůl.
 *
 * @param wallets podmínka vybírající peněženky, např. jednu peněženku
 *   jejího vlastníka nebo všechny peněženky, které uživatel vlastní.
 */
export async function deleteWalletBlockingData(
  tx: Prisma.TransactionClient,
  wallets: Prisma.WalletWhereInput,
): Promise<void> {
  // Limity kategorií v rozpočtech.
  await tx.budgetCategoryLimit.deleteMany({
    where: { budget: { wallet: wallets } },
  });

  await tx.transaction.deleteMany({ where: { wallet: wallets } });

  await tx.recurringTransaction.deleteMany({ where: { wallet: wallets } });
}
