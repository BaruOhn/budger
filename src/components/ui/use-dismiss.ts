"use client";

import { useEffect, type RefObject } from "react";

/**
 * Zavře nabídku po kliknutí mimo ni nebo klávesou Escape; po Escape vrátí
 * fokus na tlačítko, které ji otevřelo.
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
       * Klik na tlačítko nabídky necháme na tlačítku. U nabídky v portálu
       * by ji jinak stisk myši zavřel a následný klik hned znovu otevřel.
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
