"use client";

import { useEffect, type RefObject } from "react";

/**
 * Zavře rozbalovací nabídku po kliknutí mimo ni nebo klávesou Escape
 * (po Escape se fokus vrátí na tlačítko, které nabídku otevřelo).
 */
export function useDismiss(
  isOpen: boolean,
  close: () => void,
  containerRef: RefObject<HTMLElement | null>,
  triggerRef: RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;

      /*
       * Klik na tlačítko nabídky řeší samo tlačítko (přepne ji).
       * U nabídky v portálu (InlinePicker) tlačítko neleží v kontejneru:
       * bez této výjimky by ji stisk myši zavřel a následný klik hned
       * znovu otevřel – nabídka by nešla zavřít tlačítkem.
       */
      if (
        containerRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }

      close();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, close, containerRef, triggerRef]);
}
