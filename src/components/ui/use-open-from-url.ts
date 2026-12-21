"use client";

import { useEffect, useRef } from "react";

import { useDialog } from "@/components/modals/DialogProvider";
import { EDIT_QUERY_PARAM } from "@/lib/edit-link";

/** Otevře okno úpravy záznamu podle `?upravit=<id>` v adrese */
export function useOpenFromUrl<TItem extends { id: string }>(
  items: readonly TItem[],
  open: (item: TItem) => void,
) {
  const dialog = useDialog();

  // Jen jednou po načtení, ne při každé změně seznamu.
  const handledRef = useRef(false);

  // Poslední verze hodnot, aby efekt nezávisel na každém vykreslení.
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
