import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { retryOnWriteConflict } from "@/lib/prisma-errors";

interface TransactionOptions {
  // Limit v ms (výchozích 5 s nestačí hromadnému zápisu importu).
  timeout?: number;
}

/**
 * Spustí databázovou transakci a při konfliktu zápisu nebo zablokování
 * (P2034) ji zopakuje.
 *
 * Transakce běží ve výchozí izolaci Read Committed, proto souběžné
 * požadavky hlídáme výslovně (unikátním omezením, podmíněným updatem nebo
 * zámkem řádku `lockWalletRow`).
 */
export function runTransactionWithRetry<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
  { timeout }: TransactionOptions = {},
): Promise<T> {
  return retryOnWriteConflict(() =>
    prisma.$transaction(
      operation,
      timeout === undefined ? undefined : { timeout },
    ),
  );
}
