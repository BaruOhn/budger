import type { Prisma } from "@prisma/client";

import { toNumber } from "@/lib/decimal";
import {
  monthKeyToUtcStart,
  shiftMonthKey,
  type MonthKey,
} from "@/lib/month-period";
import { buildMonthTotals, type MonthTotals } from "@/lib/month-totals";
import { prisma } from "@/lib/prisma";

/**
 * Načte příjmy, výdaje a spoření peněženky po měsících. Měsíce musí jít
 * po sobě, vrátí je ve stejném pořadí i s těmi bez transakcí.
 *
 * Seskupit podle měsíce Prisma v `groupBy` neumí, proto SQL dotaz. Hodnoty
 * předáváme jako parametry `$queryRaw`, ne vložením do textu dotazu.
 */
export async function getMonthTotals(
  walletId: string,
  monthKeys: readonly MonthKey[],
): Promise<MonthTotals[]> {
  if (monthKeys.length === 0) {
    return [];
  }

  const rows = await prisma.$queryRaw<
    { month: string; type: string; amount: Prisma.Decimal }[]
  >`
    SELECT to_char("date", 'YYYY-MM') AS "month", "type", SUM("amount") AS "amount"
    FROM "Transaction"
    WHERE "walletId" = ${walletId}
      AND "date" >= ${monthKeyToUtcStart(monthKeys[0])}
      AND "date" < ${monthKeyToUtcStart(shiftMonthKey(monthKeys[monthKeys.length - 1], 1))}
    GROUP BY 1, 2
  `;

  return buildMonthTotals(
    monthKeys,
    rows.map((row) => ({
      month: row.month,
      type: row.type,
      amount: toNumber(row.amount),
    })),
  );
}
