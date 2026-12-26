import { unstable_rethrow } from "next/navigation";

import type { ActionResult } from "@/lib/action-result";

/*
 * Server action při výpadku spojení nevrátí `ActionResult`, ale vyhodí
 * chybu. Převedeme ji na stejný výsledek jako ostatní chyby, aby formulář
 * nezůstal ve stavu „Ukládám…“.
 */
export const CONNECTION_ERROR_MESSAGE =
  "Spojení se serverem se nepodařilo. Zkontroluj připojení a zkus to znovu.";

/**
 * Zavolá server action a vrátí její výsledek. Výpadek spojení vrátí jako
 * neúspěch s `CONNECTION_ERROR_MESSAGE`.
 *
 * Přesměrování z akce (`redirect()`) přichází jako vyhozená chyba, kterou
 * musí zpracovat Next.js, proto ji propustíme dál.
 */
export async function callServerAction<T>(
  action: () => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    return await action();
  } catch (error) {
    unstable_rethrow(error);

    return { ok: false, error: CONNECTION_ERROR_MESSAGE };
  }
}
