import { Prisma } from "@prisma/client";

/*
 * Tabulky, jejichž řádky lze zamknout. Název tabulky nejde předat
 * jako parametr dotazu, proto je pevně zapsaný tady – do SQL se
 * nikdy nedostane text zvenčí.
 */
const LOCKABLE_TABLES = {
  budget: Prisma.sql`"Budget"`,
  category: Prisma.sql`"Category"`,
  recurringTransaction: Prisma.sql`"RecurringTransaction"`,
  savingsGoal: Prisma.sql`"SavingsGoal"`,
  tag: Prisma.sql`"Tag"`,
} as const;

export type LockableTable = keyof typeof LOCKABLE_TABLES;

/**
 * Zamkne řádek peněženky do konce databázové transakce
 * (SELECT … FOR UPDATE).
 *
 * Používá se u vzoru „zkontroluj, pak proveď“: souběžný požadavek,
 * který chce řádek změnit, smazat nebo na něj odkázat (cizí klíč),
 * počká, až transakce skončí. Čtení a kontroly po zamčení tak
 * pracují s aktuálními daty.
 *
 * Neexistující řádek se nezamkne; existenci ověří až následné
 * čtení v akci (to už vidí i změny dokončené během čekání).
 */
export async function lockWalletRow(
  tx: Prisma.TransactionClient,
  table: LockableTable,
  walletId: string,
  id: string,
): Promise<void> {
  // Hodnoty v ${…} posílá Prisma odděleně od SQL příkazu jako parametry.
  await tx.$queryRaw`
    SELECT "id" FROM ${LOCKABLE_TABLES[table]}
    WHERE "id" = ${id} AND "walletId" = ${walletId}
    FOR UPDATE
  `;
}
