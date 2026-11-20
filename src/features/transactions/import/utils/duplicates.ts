import type { DateOnlyString } from "@/lib/dateOnly";

import type { ImportTransactionType } from "../types";

interface ComparableTransaction {
  date: DateOnlyString;
  amount: number;
  type: ImportTransactionType;
}

interface ComparableImportRow extends ComparableTransaction {
  id: string;
}

function duplicateKey({ date, amount, type }: ComparableTransaction): string {
  return `${date}|${type}|${amount.toFixed(2)}`;
}

/**
 * Najde řádky importu, které už nejspíš jsou mezi transakcemi
 * peněženky (např. při nahrání výpisu za překrývající se období).
 *
 * Shoda = stejné datum, typ a částka. Počítá se s počtem výskytů:
 * dvě stejné platby ve výpisu a jedna v peněžence znamenají jednu
 * možnou duplicitu, ne dvě. Jde jen o odhad – uživatel může řádek
 * vrátit do importu.
 */
export function findPossibleDuplicateRowIds(
  rows: readonly ComparableImportRow[],
  existingTransactions: readonly ComparableTransaction[],
): Set<string> {
  const remainingByKey = new Map<string, number>();

  for (const transaction of existingTransactions) {
    const key = duplicateKey(transaction);

    remainingByKey.set(key, (remainingByKey.get(key) ?? 0) + 1);
  }

  const duplicateRowIds = new Set<string>();

  for (const row of rows) {
    const key = duplicateKey(row);

    const remaining = remainingByKey.get(key) ?? 0;

    if (remaining > 0) {
      duplicateRowIds.add(row.id);

      remainingByKey.set(key, remaining - 1);
    }
  }

  return duplicateRowIds;
}
