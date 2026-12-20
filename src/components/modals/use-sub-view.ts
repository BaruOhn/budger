"use client";

import { useCallback, useRef, useState } from "react";

/**
 * Dílčí pohled okna (rozhodnutí 25, MOD1c): formulář a výběry, které
 * otevírají dlaždice (kategorie, štítky, ikona, barva). Při otevření se
 * fokus přesune na tlačítko zpět v hlavičce (`backButtonRef` pro
 * `Modal`), po návratu zpět na dlaždici, která pohled otevřela.
 *
 * Formulář se během dílčího pohledu odstraní a po návratu vykreslí znovu,
 * takže původní tlačítko už na stránce není. Pamatuje se proto jeho
 * pořadí mezi tlačítky okna, ne samotný prvek (20. 12. 2026).
 */
export function useSubView<View extends string>() {
  const [view, setView] = useState<View | "form">("form");

  const backButtonRef = useRef<HTMLButtonElement>(null);

  const triggerIndexRef = useRef(-1);

  const open = useCallback((next: View) => {
    // Dlaždice, na kterou uživatel klikl – po návratu na ni vrátíme fokus.
    const trigger = document.activeElement;

    triggerIndexRef.current = getDialogButtons(
      trigger?.closest(DIALOG_SELECTOR),
    ).findIndex((button) => button === trigger);

    setView(next);

    window.requestAnimationFrame(() => backButtonRef.current?.focus());
  }, []);

  const back = useCallback(() => {
    setView("form");

    // Tlačítko zpět je ještě na stránce – podle něj se najde okno.
    const dialog = backButtonRef.current?.closest(DIALOG_SELECTOR);

    // Posunutí formuláře obnovuje `Modal`, fokus ho nesmí změnit.
    window.requestAnimationFrame(() =>
      getDialogButtons(dialog)[triggerIndexRef.current]?.focus({
        preventScroll: true,
      }),
    );
  }, []);

  // Bez přesunu fokusu (zavření okna).
  const reset = useCallback(() => setView("form"), []);

  return { view, isForm: view === "form", open, back, reset, backButtonRef };
}

const DIALOG_SELECTOR = '[role="dialog"]';

function getDialogButtons(dialog: Element | null | undefined) {
  return Array.from(dialog?.querySelectorAll("button") ?? []);
}
