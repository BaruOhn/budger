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

// Pod tlačítkem musí zbýt aspoň tolik, jinak se nabídka otevře nahoru,
// je-li tam víc místa (pár řádků seznamu, pole Hledat a Hotovo).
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
  matchTriggerWidth = false,
  triggerId: customTriggerId,
  panelClassName,
}: {
  // Jméno nabídky pro čtečky („Kategorie řádku“).
  label: string;

  /*
   * Doplňkové třídy panelu – např. obrys, když se nabídka otevírá nad
   * plochou se stejným podkladem (výběr peněženky v sidebaru).
   */
  panelClassName?: string;

  // Nabídka široká jako tlačítko (výběr se vzhledem pole, `SelectField`).
  matchTriggerWidth?: boolean;

  // Vlastní id tlačítka (pole ve `Field`, na které ukazuje popisek).
  triggerId?: string;
  renderTrigger: (props: TriggerProps) => ReactNode;
  // Obsah dostane funkci pro zavření (po výběru jedné položky).
  children: (close: () => void) => ReactNode;
}) {
  const panelId = useId();

  const generatedTriggerId = useId();

  const triggerId = customTriggerId ?? generatedTriggerId;

  const triggerRef = useRef<HTMLButtonElement>(null);

  const panelRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);

  // Nahoru se nabídka ukotví spodkem nad tlačítko (`bottom`).
  const [position, setPosition] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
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

    // Posun stránky by nabídku od tlačítka odtrhl – zavře se.
    const handleScroll = (event: Event) => {
      /*
       * Klávesnice telefonu po klepnutí do pole Hledat v nabídce stránku
       * sama posune – to nabídku zavřít nesmí.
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
              /*
               * Escape zavře jen nabídku. Zastaví se i ostatní posluchače
               * na dokumentu – jinak by Escape zavřel i okno pod nabídkou.
               */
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
