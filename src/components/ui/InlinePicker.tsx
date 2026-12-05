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

import { useDismiss } from "./useDismiss";

const PANEL_WIDTH = 272;
const PANEL_MAX_HEIGHT = 360;
const GAP = 8;

interface TriggerProps {
  id: string;
  ref: RefObject<HTMLButtonElement | null>;
  onClick: () => void;
  "aria-expanded": boolean;
  "aria-controls": string;
  "aria-haspopup": "dialog";
}

/**
 * Vyskakovací výběr přímo v řádku (MOD1c2) – kontrola importu, kde by
 * okno při desítkách řádků zdržovalo. Obsah jsou stejné seznamy jako
 * v oknech (`CategoryOptionList`, `TagOptionList`).
 *
 * Nabídka se vykreslí přes portál s pevnou pozicí u tlačítka, aby ji
 * neořízl řádek s `overflow-hidden`; když se dolů nevejde, otevře se
 * nahoru. Zavře ji Escape, kliknutí mimo nebo posun stránky; po
 * otevření dostane fokus, po zavření ho vrátí tlačítku.
 */
export default function InlinePicker({
  label,
  renderTrigger,
  children,
}: {
  // Jméno nabídky pro čtečky („Kategorie řádku“).
  label: string;
  renderTrigger: (props: TriggerProps) => ReactNode;
  // Obsah dostane funkci pro zavření (po výběru jedné položky).
  children: (close: () => void) => ReactNode;
}) {
  const panelId = useId();

  const triggerId = useId();

  const triggerRef = useRef<HTMLButtonElement>(null);

  const panelRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);

  // Nahoru se nabídka ukotví spodkem nad tlačítko (`bottom`).
  const [position, setPosition] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    maxHeight: number;
  } | null>(null);

  const close = useCallback(() => {
    setIsOpen(false);

    // Tlačítko podle id – funkce se předává obsahu a nesmí číst ref.
    window.requestAnimationFrame(() =>
      document.getElementById(triggerId)?.focus(),
    );
  }, [triggerId]);

  // Klik mimo zavře bez vrácení fokusu (uživatel kliká jinam).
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

      const openUp = spaceBelow < 200 && spaceAbove > spaceBelow;

      const maxHeight = Math.min(
        PANEL_MAX_HEIGHT,
        openUp ? spaceAbove : spaceBelow,
      );

      const left = Math.min(
        Math.max(GAP, rect.left),
        window.innerWidth - PANEL_WIDTH - GAP,
      );

      setPosition(
        openUp
          ? { bottom: window.innerHeight - rect.top + GAP, left, maxHeight }
          : { top: rect.bottom + GAP, left, maxHeight },
      );
    };

    place();

    // Posun stránky by nabídku od tlačítka odtrhl – zavře se.
    const handleScroll = (event: Event) => {
      if (!panelRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    window.addEventListener("resize", place);
    window.addEventListener("scroll", handleScroll, true);

    // Fokus na vybranou položku (den v kalendáři, kategorie), jinak na
    // první tlačítko. Selektory se zkoušejí postupně – jeden seznam
    // selektorů by vrátil první shodu v pořadí dokumentu.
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
  }, [isOpen]);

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
            className={cn(
              "fixed z-50 overflow-y-auto overscroll-contain",
              "rounded-3xl border border-border bg-surface p-2 shadow-2xl",
            )}
            style={{
              top: position.top,
              bottom: position.bottom,
              left: position.left,
              width: PANEL_WIDTH,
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
