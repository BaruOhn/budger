import { unstable_rethrow } from "next/navigation";

import { isForeignKeyConstraintError } from "@/lib/prisma-errors";

/**
 * Výsledek server action.
 *
 * Next.js v produkci skrývá text vyhozených chyb, proto chybu klientovi
 * vracíme jako hodnotu.
 */
export type ActionResult<T = void> =
  { ok: true; data: T } | { ok: false; error: string };

const UNEXPECTED_ERROR_MESSAGE =
  "Došlo k neočekávané chybě. Zkus to prosím znovu.";

const CONCURRENT_CHANGE_MESSAGE =
  "Související záznam byl mezitím změněn nebo smazán. Obnov stránku a zkus to znovu.";

/**
 * Chyba, jejíž text ukážeme uživateli.
 *
 * Text ostatních chyb (např. z databáze) nezobrazujeme, může obsahovat
 * interní detaily.
 */
export class ActionError extends Error {}

/**
 * Spustí tělo server action a převede výsledek nebo chybu na `ActionResult`.
 *
 * Uvnitř akce chyby dál vyhazujeme, aby se databázová transakce vrátila
 * zpět.
 */
export async function runAction<T>(
  action: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await action() };
  } catch (error) {
    // `redirect()` a `notFound()` vyhazují chybu, kterou musí zpracovat Next.js.
    unstable_rethrow(error);

    if (error instanceof ActionError) {
      return { ok: false, error: error.message };
    }

    console.error("[SERVER_ACTION]", error);

    /*
     * Odkazovaný záznam (např. kategorii nové transakce) mezitím smazal
     * souběžný požadavek.
     */
    if (isForeignKeyConstraintError(error)) {
      return { ok: false, error: CONCURRENT_CHANGE_MESSAGE };
    }

    return { ok: false, error: UNEXPECTED_ERROR_MESSAGE };
  }
}
