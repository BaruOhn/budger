"use client";

import { useState, useTransition } from "react";

import { useDialog } from "@/components/modals/DialogProvider";
import type { ActionResult } from "@/lib/action-result";
import { callServerAction } from "@/lib/call-server-action";

interface RunOptions<T> {
  /*
   * Běží ještě uvnitř přechodu, takže tlačítko zůstane ve stavu
   * „Ukládám…“, dokud se nezavře okno nebo nedokončí přesměrování.
   */
  onSuccess?: (data: T) => void | Promise<void>;

  // Chybu akce mimo formulář (smazání, připnutí) ukážeme v dialogu s tímto nadpisem.
  errorTitle?: string;

  // Vlastní zobrazení chyby, např. jako zpráva v konverzaci s asistentem.
  onError?: (message: string) => void;
}

/**
 * Spouští server actions z komponenty: hlídá stav čekání, chybu akce
 * i výpadek spojení.
 *
 * Bez `errorTitle` a `onError` uloží chybu do `error`, kde ji formulář
 * zobrazí. `run` vrátí, jestli akce uspěla.
 */
export function useServerAction() {
  const dialog = useDialog();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = <T>(
    action: () => Promise<ActionResult<T>>,
    { onSuccess, errorTitle, onError }: RunOptions<T> = {},
  ): Promise<boolean> => {
    setError(null);

    return new Promise((resolve) => {
      startTransition(async () => {
        const result = await callServerAction(action);

        if (result.ok) {
          await onSuccess?.(result.data);
        } else if (onError) {
          onError(result.error);
        } else if (errorTitle) {
          await dialog.alert({ title: errorTitle, description: result.error });
        } else {
          setError(result.error);
        }

        resolve(result.ok);
      });
    });
  };

  return { run, isPending, error, setError };
}
