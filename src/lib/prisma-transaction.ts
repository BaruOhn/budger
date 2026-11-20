import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

import { retryOnWriteConflict } from "@/lib/prisma-errors";

interface TransactionOptions {
  isolationLevel?: Prisma.TransactionIsolationLevel;

  // Nejdelší doba běhu transakce v ms (Prisma má výchozí 5 s).
  timeout?: number;
}

/**
 * Databázová transakce, která se při souběžném zápisu (P2034)
 * automaticky zopakuje.
 *
 * Výchozí izolace je serializovatelná – změna se chová, jako by
 * žádný jiný požadavek neběžel současně.
 */
export function runTransactionWithRetry<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
  { isolationLevel = "Serializable", timeout }: TransactionOptions = {},
): Promise<T> {
  return retryOnWriteConflict(() =>
    // timeout se předá jen když je zadaný, jinak platí výchozí hodnota Prismy.
    prisma.$transaction(operation, {
      isolationLevel,
      ...(timeout === undefined ? {} : { timeout }),
    }),
  );
}
