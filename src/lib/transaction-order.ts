import type { Prisma } from "@prisma/client";

/*
 * Řazení transakcí v seznamech: od nejnovějšího dne, v rámci dne naposledy
 * přidaná první. Transakce přidané ve stejný okamžik, např. z více
 * pravidelných plánů, rozliší až ID. Bez něj by databáze jejich pořadí
 * mohla po každé úpravě změnit.
 */
export const NEWEST_TRANSACTIONS_FIRST = [
  { date: "desc" },
  { createdAt: "desc" },
  { id: "desc" },
] satisfies Prisma.TransactionOrderByWithRelationInput[];
