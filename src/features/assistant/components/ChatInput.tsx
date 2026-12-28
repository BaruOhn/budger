"use client";

import { useEffect, useRef } from "react";
import { SendHorizontal } from "lucide-react";

import { FOCUS_RING } from "@/components/ui/focus-ring";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import { MAX_MESSAGE_LENGTH } from "../constants";

/**
 * Vykreslí pole pro zprávu s odesílacím tlačítkem. Enter zprávu odešle,
 * Shift+Enter zalomí řádek.
 */
export default function ChatInput({
  value,
  onChange,
  onSend,
  isLoading,
  isDisabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  isLoading: boolean;

  // Bez nastaveného asistenta psát nejde, vysvětlení je na stránce.
  isDisabled?: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Pole roste s textem, nejvýš do `max-h-60`.
  useEffect(() => {
    const textarea = textareaRef.current;

    if (!textarea) {
      return;
    }

    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [value]);

  return (
    /*
     * Pole má stejný sloupec jako zprávy, aby konverzace a pole byly stejně
     * široké a pod sebou. Spodní odstup dává layout stránky.
     */
    <div className="w-full bg-background pb-3 pr-4 pt-2">
      <div className="mx-auto max-w-3xl">
        {/*
         * Rámeček je popisek pole, klik kamkoli do něj zaměří textové pole.
         * Jméno pole dává `aria-label`, ne text rámečku.
         */}
        <label
          className={cn(
            "relative flex cursor-text items-end gap-2",
            "rounded-surface",
            "bg-surface px-4 py-3",
            "transition-shadow",
            FOCUS_RING.fieldWithin,
          )}
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            maxLength={MAX_MESSAGE_LENGTH}
            aria-label="Zpráva pro Budgera"
            placeholder={
              isDisabled
                ? "Asistent zatím není zapnutý"
                : "Zeptej se Budgera na cokoliv…"
            }
            className={cn(
              "max-h-60 w-full resize-none",
              "bg-transparent py-2",
              TEXT.field,
              "text-foreground",
              "outline-none",
              "placeholder:text-foreground-disabled",
            )}
            /*
             * Během odpovědi pole jen zamkneme. Vypnuté by ztratilo kurzor
             * a uživatel by do něj musel před další otázkou znovu kliknout.
             */
            readOnly={isLoading}
            disabled={isDisabled}
            onKeyDown={(event) => {
              /*
               * Při skládání znaku (`isComposing`, např. čínština nebo háček
               * na macOS) Enter dokončí znak, zprávu neodešle.
               */
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                onSend();
              }
            }}
          />

          <button
            type="button"
            disabled={!value.trim() || isLoading || isDisabled}
            onClick={() => {
              onSend();

              // Tlačítko se po odeslání vypne, kurzor proto vrátíme do pole.
              textareaRef.current?.focus();
            }}
            aria-label="Odeslat zprávu"
            className={cn(
              "mb-1 flex size-10 shrink-0",
              "items-center justify-center",
              "rounded-full",
              "bg-primary text-primary-foreground",
              "transition-[transform,background-color]",
              "hover:bg-primary-hover",
              "active:scale-95",
              "disabled:bg-surface-active",
              "disabled:text-foreground-disabled",
              "disabled:active:scale-100",
            )}
          >
            <SendHorizontal size={20} aria-hidden="true" />
          </button>
        </label>

        <p
          className={cn(
            TEXT.caption,
            "mt-2 text-center text-foreground-disabled",
          )}
        >
          Budger je asistent, nikoliv finanční poradce. Může chybovat, proto si
          důležité informace a výstupy vždy ověř.
        </p>
      </div>
    </div>
  );
}
