"use client";

import { useCallback, useRef, useState } from "react";

const DIALOG_SELECTOR = '[role="dialog"]';

function getDialogButtons(dialog: Element | null | undefined) {
  return Array.from(dialog?.querySelectorAll("button") ?? []);
}

/**
 * Řídí dílčí pohled okna – výběr kategorie, štítků, ikony nebo barvy
 * místo formuláře.
 *
 * Při otevření přesune fokus na tlačítko zpět, po návratu na dlaždici,
 * která pohled otevřela. Formulář během dílčího pohledu odstraníme,
 * takže dlaždici si pamatujeme podle pořadí mezi tlačítky okna, ne jako
 * prvek.
 */
export function useSubView<View extends string>() {
  const [view, setView] = useState<View | "form">("form");
  const backButtonRef = useRef<HTMLButtonElement>(null);
  const triggerIndexRef = useRef(-1);

  const open = useCallback((next: View) => {
    const trigger = document.activeElement;

    triggerIndexRef.current = getDialogButtons(
      trigger?.closest(DIALOG_SELECTOR),
    ).findIndex((button) => button === trigger);

    setView(next);
    window.requestAnimationFrame(() => backButtonRef.current?.focus());
  }, []);

  const back = useCallback(() => {
    setView("form");

    // Okno najdeme podle tlačítka zpět, které je ještě na stránce.
    const dialog = backButtonRef.current?.closest(DIALOG_SELECTOR);

    // Posunutí formuláře obnovuje `Modal`, fokus ho nesmí změnit.
    window.requestAnimationFrame(() =>
      getDialogButtons(dialog)[triggerIndexRef.current]?.focus({
        preventScroll: true,
      }),
    );
  }, []);

  return { view, open, back, backButtonRef };
}

export type SubView<View extends string> = ReturnType<typeof useSubView<View>>;
