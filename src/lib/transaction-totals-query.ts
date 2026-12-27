import type { Prisma } from "@prisma/client";

import { toNumber } from "@/lib/decimal";
import { prisma } from "@/lib/prisma";
import type { TypeTotal } from "@/lib/transaction-totals";

/*
 * Sčítá databáze, jednotlivé transakce proto do aplikace nepřenášíme.
 * Přístup k peněžence ověřuje volající.
 */

/** Sečte transakce podle typu. Typ bez transakcí ve výsledku chybí. */
export async function sumByType(
  where: Prisma.TransactionWhereInput,
): Promise<TypeTotal[]> {
  const rows = await prisma.transaction.groupBy({
    by: ["type"],
    where,
    _sum: { amount: true },
  });

  return rows.map((row) => ({
    type: row.type,
    amount: toNumber(row._sum.amount),
  }));
}

/**
 * Sečte transakce podle ID kategorie. Vklady a výběry kategorii nemají,
 * proto je vynecháme.
 */
export async function sumByCategory(
  where: Prisma.TransactionWhereInput,
): Promise<Map<string, number>> {
  const rows = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where,
    _sum: { amount: true },
  });

  return new Map(
    rows.flatMap((row) =>
      row.categoryId
        ? [[row.categoryId, toNumber(row._sum.amount)] as const]
        : [],
    ),
  );
}
