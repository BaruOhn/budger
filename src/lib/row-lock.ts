import { Prisma } from "@prisma/client";

/*
 * Název tabulky nejde předat jako parametr dotazu, proto ho zapisujeme
 * pevně tady (do SQL se tak nedostane text zvenčí).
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
 * Zamkne řádek peněženky do konce databázové transakce (`SELECT … FOR UPDATE`).
 *
 * Používáme ho pro vzor „zkontroluj, pak proveď“: souběžný požadavek, který
 * chce řádek změnit nebo na něj odkázat, počká na konec transakce, takže
 * kontrola po zamčení vidí aktuální data. Neexistující řádek se nezamkne
 * (jeho existenci ověříme až následným čtením).
 */
export async function lockWalletRow(
  tx: Prisma.TransactionClient,
  table: LockableTable,
  walletId: string,
  id: string,
): Promise<void> {
  // Hodnoty v ${…} jdou do databáze jako parametry, ne jako text SQL.
  await tx.$queryRaw`
    SELECT "id" FROM ${LOCKABLE_TABLES[table]}
    WHERE "id" = ${id} AND "walletId" = ${walletId}
    FOR UPDATE
  `;
}
