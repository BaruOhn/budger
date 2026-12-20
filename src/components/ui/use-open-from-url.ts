"use client";

import { useEffect, useRef } from "react";

import { useDialog } from "@/components/modals/DialogProvider";

import { EDIT_QUERY_PARAM } from "@/lib/edit-link";

/*
 * Odkaz přímo na záznam (NEW-8 S5 B): `?upravit=<id>` na stránce se
 * seznamem otevře okno úpravy daného záznamu – např. z karty novinek
 * na Přehledu. Parametr se po otevření z adresy odebere (replaceState,
 * bez nového načtení), aby obnovení stránky okno neotevíralo znovu.
 */

export function useOpenFromUrl<TItem extends { id: string }>(
  items: readonly TItem[],
  open: (item: TItem) => void,
) {
  const dialog = useDialog();

  // Jen jednou po načtení stránky, ne při každé změně seznamu.
  const handledRef = useRef(false);

  // Poslední verze funkcí bez toho, aby efekt závisel na každém vykreslení.
  const latest = useRef({ items, open, dialog });

  useEffect(() => {
    latest.current = { items, open, dialog };
  });

  useEffect(() => {
    if (handledRef.current) {
      return;
    }

    handledRef.current = true;

    const url = new URL(window.location.href);
    const id = url.searchParams.get(EDIT_QUERY_PARAM);

    if (!id) {
      return;
    }

    url.searchParams.delete(EDIT_QUERY_PARAM);
    window.history.replaceState(window.history.state, "", url);

    const { items, open, dialog } = latest.current;
    const item = items.find((candidate) => candidate.id === id);

    if (item) {
      open(item);

      return;
    }

    // Záznam mezitím někdo smazal nebo mu změnil měsíc.
    void dialog.alert({
      title: "Záznam se nepodařilo najít",
      description:
        "Mezitím ho někdo smazal, nebo mu změnil datum do jiného měsíce.",
      confirmLabel: "Rozumím",
    });
  }, []);
}
