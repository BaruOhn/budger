import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

import { retryOnWriteConflict } from "@/lib/prisma-errors";

interface TransactionOptions {
  // Nejdelší doba běhu transakce v ms (Prisma má výchozí 5 s).
  timeout?: number;
}

/**
 * Databázová transakce, která se při konfliktu zápisu nebo
 * vzájemném zablokování (P2034) automaticky zopakuje.
 *
 * Běží ve výchozí izolaci PostgreSQL (Read Committed), stejně jako
 * ostatní transakce v aplikaci. Souběžné požadavky se hlídají
 * výslovně: unikátním omezením, podmíněným updatem nebo zámkem
 * řádku (lockWalletRow).
 */
export function runTransactionWithRetry<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
  { timeout }: TransactionOptions = {},
): Promise<T> {
  return retryOnWriteConflict(() =>
    // timeout se předá jen když je zadaný, jinak platí výchozí hodnota Prismy.
    prisma.$transaction(
      operation,
      timeout === undefined ? undefined : { timeout },
    ),
  );
}
