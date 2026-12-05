"use client";

import { useId, useRef } from "react";

import { CalendarDays } from "lucide-react";

import { formatDateOnlyLabel } from "@/lib/dateLabel";
import { localDateToDateOnly } from "@/lib/dateOnly";
import { cn } from "@/lib/utils";

/**
 * Datum pod nadpisem okna (MOD1b): „Dnes, 5. prosince 2026“ s ikonou
 * kalendáře. Kliknutí na text i ikonu otevře výběr data prohlížeče –
 * hodnotu drží skryté nativní pole `type="date"`, které okno nemusí
 * zobrazovat jako samostatné pole. Čtečka slyší „Datum: …. Změnit“.
 */
export default function HeaderDatePicker({
  id,
  value,
  onChange,
  min,
  max,
  label = "Datum",
  disabled = false,
  error,
}: {
  // Id tlačítka – na něj se přesune fokus při chybě.
  id?: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  label?: string;
  disabled?: boolean;
  error?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const errorId = useId();

  const text = formatDateOnlyLabel(value, localDateToDateOnly(new Date()));

  const openPicker = () => {
    const input = inputRef.current;

    if (!input || disabled) {
      return;
    }

    try {
      input.showPicker();
    } catch {
      // Prohlížeč bez `showPicker` – aspoň zaměří pole s datem.
      input.focus();
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <button
          id={id}
          type="button"
          onClick={openPicker}
          disabled={disabled}
          aria-label={`${label}: ${text}. Změnit`}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            "inline-flex items-center gap-2 rounded-full px-3 py-1.5",
            "text-sm font-bold text-foreground-muted",
            "transition-colors hover:bg-surface-hover hover:text-foreground",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
            "disabled:cursor-not-allowed disabled:opacity-60",
            error && "text-danger hover:text-danger",
          )}
        >
          <CalendarDays size={16} aria-hidden="true" className="shrink-0" />
          {text}
        </button>

        {/*
         * Skryté pole drží hodnotu a ukotví nabídku prohlížeče pod
         * tlačítkem; ovládá se jen přes tlačítko výše.
         */}
        <input
          ref={inputRef}
          type="date"
          value={value}
          min={min}
          max={max}
          onChange={(event) => onChange(event.target.value)}
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0"
        />
      </div>

      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-1 text-xs font-bold text-danger"
        >
          {error}
        </p>
      )}
    </div>
  );
}
