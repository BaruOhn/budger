"use client";

import { useId } from "react";

import { CalendarDays, ChevronRight } from "lucide-react";

import { formatDateOnlyLabel } from "@/lib/date-label";
import { localDateToDateOnly } from "@/lib/date-only";
import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

/**
 * Datum pod nadpisem okna (MOD1b): „Dnes, 5. prosince 2026“ s ikonou
 * kalendáře. Kliknutí na celé datum otevře dílčí pohled okna
 * „Vybrat datum“ s kalendářem (`Calendar`, MOD1g) – stejně jako dlaždice
 * kategorie. Čtečka slyší „Datum: …. Změnit“.
 */
export default function HeaderDatePicker({
  id,
  value,
  onOpen,
  label = "Datum",
  disabled = false,
  error,
}: {
  // Id tlačítka – na něj se přesune fokus při chybě.
  id?: string;
  value: string;
  onOpen: () => void;
  label?: string;
  disabled?: boolean;
  error?: string;
}) {
  const errorId = useId();

  const text = formatDateOnlyLabel(value, localDateToDateOnly(new Date()));

  return (
    <div className="flex flex-col items-center">
      <button
        id={id}
        type="button"
        onClick={onOpen}
        disabled={disabled}
        aria-label={`${label}: ${text}. Změnit`}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          "inline-flex items-center gap-2 rounded-full px-3 py-1.5",
          TEXT.strong,
          "text-foreground-muted",
          "transition-colors hover:bg-surface-hover hover:text-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
          "disabled:cursor-not-allowed disabled:opacity-60",
          error && "text-danger hover:text-danger",
        )}
      >
        <CalendarDays size={16} aria-hidden="true" className="shrink-0" />
        {text}
        {/* Stejná šipka jako u dlaždic, které otevírají dílčí pohled. */}
        <ChevronRight size={16} aria-hidden="true" className="shrink-0" />
      </button>

      {error && (
        <p
          id={errorId}
          role="alert"
          className={cn(TEXT.caption, "mt-1 text-danger")}
        >
          {error}
        </p>
      )}
    </div>
  );
}
