"use client";

import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

import { useDismiss } from "./use-dismiss";

const PANEL_WIDTH = 272;
const PANEL_MAX_HEIGHT = 360;
const GAP = 8;

/**
 * Méně místa pod tlačítkem nestačí ani na pár řádků s polem Hledat,
 * nabídku pak otevřeme nahoru, je-li tam víc místa.
 */
const MIN_SPACE_BELOW = 280;

interface TriggerProps {
  id: string;
  ref: RefObject<HTMLButtonElement | null>;
  onClick: () => void;
  "aria-expanded": boolean;
  "aria-controls": string;
  "aria-haspopup": "dialog";
}

/**
 * Vyskakovací nabídka u tlačítka (výběr měsíce, výběr v poli, kategorie
 * v řádku importu).
 * Posun stránky ji zavře, protože by se od tlačítka odtrhla.
 */
export default function InlinePicker({
  label,
  renderTrigger,
  children,
  matchTriggerWidth = false,
  triggerId: customTriggerId,
  panelClassName,
}: {
  label: string;

  // Např. obrys, když se nabídka otevírá nad plochou se stejným podkladem. 
  panelClassName?: string;

  matchTriggerWidth?: boolean;

  // Id z `Field`, na které ukazuje popisek pole. 
  triggerId?: string;
  renderTrigger: (props: TriggerProps) => ReactNode;
  // Obsah dostane funkci pro zavření po výběru položky. 
  children: (close: () => void) => ReactNode;
}) {
  const panelId = useId();

  const generatedTriggerId = useId();

  const triggerId = customTriggerId ?? generatedTriggerId;

  const triggerRef = useRef<HTMLButtonElement>(null);

  const panelRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);

  // Nabídku otevřenou nahoru kotvíme spodkem (`bottom`). 
  const [position, setPosition] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);

  const close = useCallback(() => {
    setIsOpen(false);

    // Tlačítko hledáme podle id, funkce se předává obsahu a nesmí číst ref. 
    window.requestAnimationFrame(() =>
      document.getElementById(triggerId)?.focus(),
    );
  }, [triggerId]);

  // Po kliknutí mimo fokus nevracíme, uživatel kliká jinam. 
  const dismiss = useCallback(() => setIsOpen(false), []);

  useDismiss(isOpen, dismiss, panelRef, triggerRef);

  useLayoutEffect(() => {
    if (!isOpen) {
      return;
    }

    const place = () => {
      const rect = triggerRef.current?.getBoundingClientRect();

      if (!rect) {
        return;
      }

      const spaceBelow = window.innerHeight - rect.bottom - GAP * 2;

      const spaceAbove = rect.top - GAP * 2;

      const openUp = spaceBelow < MIN_SPACE_BELOW && spaceAbove > spaceBelow;

      const maxHeight = Math.min(
        PANEL_MAX_HEIGHT,
        openUp ? spaceAbove : spaceBelow,
      );

      const width = matchTriggerWidth
        ? Math.max(rect.width, PANEL_WIDTH)
        : PANEL_WIDTH;

      const left = Math.min(
        Math.max(GAP, rect.left),
        window.innerWidth - width - GAP,
      );

      setPosition(
        openUp
          ? {
              bottom: window.innerHeight - rect.top + GAP,
              left,
              width,
              maxHeight,
            }
          : { top: rect.bottom + GAP, left, width, maxHeight },
      );
    };

    place();

    const handleScroll = (event: Event) => {
      /**
       * Klávesnice telefonu po klepnutí do pole Hledat posune stránku sama,
       * to nabídku zavřít nesmí.
       */
      if (
        event.target === document &&
        document.activeElement instanceof HTMLInputElement &&
        panelRef.current?.contains(document.activeElement)
      ) {
        return;
      }

      if (!panelRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    window.addEventListener("resize", place);
    window.addEventListener("scroll", handleScroll, true);

    /**
     * Fokus dáme na vybranou položku, jinak na první tlačítko. Selektory
     * zkoušíme postupně, jeden seznam by vrátil první shodu v dokumentu.
     */
    const frame = window.requestAnimationFrame(() => {
      const panel = panelRef.current;

      const target = [
        "[data-autofocus]",
        '[aria-checked="true"]',
        '[aria-pressed="true"]',
        "button:not([disabled])",
      ]
        .map((selector) => panel?.querySelector<HTMLElement>(selector))
        .find(Boolean);

      target?.focus();
    });

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [isOpen, matchTriggerWidth]);

  return (
    <>
      {renderTrigger({
        id: triggerId,
        ref: triggerRef,
        onClick: () => setIsOpen((current) => !current),
        "aria-expanded": isOpen,
        "aria-controls": panelId,
        "aria-haspopup": "dialog",
      })}
      {isOpen &&
        position &&
        createPortal(
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-label={label}
            onKeyDown={(event) => {
              // Escape zastavíme, aby zavřel jen nabídku, ne i okno pod ní. 
              if (event.key === "Escape") {
                event.nativeEvent.stopImmediatePropagation();
                close();
              }
            }}
            className={cn(
              "fixed z-50 overflow-y-auto overscroll-contain",
              "rounded-surface bg-surface p-2 shadow-overlay",
              panelClassName,
            )}
            style={{
              top: position.top,
              bottom: position.bottom,
              left: position.left,
              width: position.width,
              maxHeight: position.maxHeight,
            }}
          >
            {children(close)}
          </div>,
          document.body,
        )}
    </>
  );
}
