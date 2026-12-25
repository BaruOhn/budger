"use client";

import { useId } from "react";
import { CalendarDays, ChevronRight } from "lucide-react";

import { formatDateOnlyLabel } from "@/lib/date-label";
import { localDateToDateOnly } from "@/lib/date-only";
import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

/**
 * Vykreslí datum pod nadpisem okna („Dnes, 5. prosince 2026“), které otevře
 * dílčí pohled s kalendářem.
 */
export default function HeaderDatePicker({
  id,
  value,
  onOpen,
  label = "Datum",
  disabled = false,
  error,
}: {
  // Na tlačítko přesuneme fokus při chybě formuláře.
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
