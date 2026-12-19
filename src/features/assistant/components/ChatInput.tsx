"use client";

import { useEffect, useRef } from "react";

import { SendHorizontal } from "lucide-react";

import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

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

  // Asistent není nastavený – psát nejde (vysvětlení je na stránce).
  isDisabled?: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!textareaRef.current) {
      return;
    }

    textareaRef.current.style.height = "auto";

    textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
  }, [value]);

  return (
    /*
     * Stejný sloupec jako zprávy (odsazení vpravo vně, uvnitř nejvýš
     * 768 px), aby pole a konverzace byly stejně široké a pod sebou
     * (15. 12. 2026). Dole jen 12 px – zbytek dává layout stránky.
     */
    <div className="w-full bg-background pb-3 pr-4 pt-2">
      <div className="mx-auto max-w-3xl">
        {/*
         * Rámeček je popisek pole: kliknutí kamkoli do něj zaměří
         * textové pole (MOD1a), odesílací tlačítko funguje samostatně.
         * Jméno pole dává jeho `aria-label`, ne text rámečku.
         */}
        <label
          className={cn(
            "relative flex cursor-text items-end gap-2",
            "rounded-surface",
            "bg-surface px-4 py-3",
            "transition-shadow",
            "focus-within:ring-4",
            "focus-within:ring-focus-ring/20",
          )}
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(event) => onChange(event.target.value)}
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
            disabled={isLoading || isDisabled}
            onKeyDown={(event) => {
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
            onClick={onSend}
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
            <SendHorizontal size={20} />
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
