import { unstable_rethrow } from "next/navigation";

import { isForeignKeyConstraintError } from "@/lib/prisma-errors";

/**
 * Výsledek server action.
 *
 * Next.js v produkčním buildu skrývá text vyhozených chyb,
 * proto akce chyby nevyhazují ke klientovi, ale vracejí je.
 */
export type ActionResult<T = void> =
  { ok: true; data: T } | { ok: false; error: string };

const UNEXPECTED_ERROR_MESSAGE =
  "Došlo k neočekávané chybě. Zkuste to prosím znovu.";

const CONCURRENT_CHANGE_MESSAGE =
  "Související záznam byl mezitím změněn nebo smazán. Obnovte stránku a zkuste to znovu.";

/**
 * Chyba, jejíž text je určený uživateli.
 *
 * Ostatní chyby (např. z databáze) se uživateli nezobrazí,
 * protože mohou obsahovat interní detaily.
 */
export class ActionError extends Error {}

/**
 * Spustí tělo server action a převede výsledek na ActionResult.
 *
 * Uvnitř akce se chyby dál vyhazují – díky tomu se
 * např. databázová transakce při chybě vrátí zpět.
 */
export async function runAction<T>(
  action: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await action() };
  } catch (error) {
    /*
     * redirect() a notFound() fungují přes vyhozenou chybu,
     * kterou musí zpracovat Next.js.
     */
    unstable_rethrow(error);

    if (error instanceof ActionError) {
      return { ok: false, error: error.message };
    }

    console.error("[SERVER_ACTION]", error);

    /*
     * Souběžný požadavek mezitím smazal záznam, na který
     * se akce odkazuje (např. kategorii nové transakce).
     */
    if (isForeignKeyConstraintError(error)) {
      return { ok: false, error: CONCURRENT_CHANGE_MESSAGE };
    }

    return { ok: false, error: UNEXPECTED_ERROR_MESSAGE };
  }
}
