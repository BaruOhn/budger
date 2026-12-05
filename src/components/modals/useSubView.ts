"use client";

import { useCallback, useRef, useState } from "react";

/**
 * Dílčí pohled okna (rozhodnutí 25, MOD1c): formulář a výběry, které
 * otevírají dlaždice (kategorie, štítky, ikona, barva). Při otevření se
 * fokus přesune na tlačítko zpět v hlavičce (`backButtonRef` pro
 * `Modal`), po návratu zpět na dlaždici, která pohled otevřela.
 */
export function useSubView<View extends string>() {
  const [view, setView] = useState<View | "form">("form");

  const backButtonRef = useRef<HTMLButtonElement>(null);

  const triggerRef = useRef<HTMLElement | null>(null);

  const open = useCallback((next: View) => {
    // Dlaždice, na kterou uživatel klikl – po návratu na ni vrátíme fokus.
    triggerRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    setView(next);

    window.requestAnimationFrame(() => backButtonRef.current?.focus());
  }, []);

  const back = useCallback(() => {
    setView("form");

    window.requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  // Bez přesunu fokusu (zavření okna).
  const reset = useCallback(() => setView("form"), []);

  return { view, isForm: view === "form", open, back, reset, backButtonRef };
}
