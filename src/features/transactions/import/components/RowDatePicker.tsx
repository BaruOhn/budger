"use client";

import { CalendarDays } from "lucide-react";

import Calendar from "@/components/ui/Calendar";
import InlinePicker from "@/components/ui/InlinePicker";
import { formatDateOnlyShort } from "@/lib/dateLabel";
import { cn } from "@/lib/utils";

/**
 * Datum v řádku kontroly importu (MOD1g): celé datum i s ikonou je
 * tlačítko, které otevře nabídku s kalendářem. Dřív šlo otevřít jen
 * přes ikonu nativního pole a výběr vypadal v každém prohlížeči jinak.
 */
export function RowDatePicker({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const text = formatDateOnlyShort(value);

  return (
    <InlinePicker
      label="Datum transakce"
      renderTrigger={(triggerProps) => (
        <button
          {...triggerProps}
          type="button"
          disabled={disabled}
          aria-label={`Datum transakce: ${text}. Změnit`}
          className={cn(
            "-mx-1.5 flex items-center gap-1.5 rounded-full px-1.5 py-0.5",
            "font-medium tabular-nums transition-colors",
            "hover:bg-surface-hover hover:text-foreground",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
            "disabled:cursor-not-allowed disabled:hover:bg-transparent",
          )}
        >
          <CalendarDays size={13} aria-hidden="true" />
          {text}
        </button>
      )}
    >
      {(close) => (
        <Calendar
          compact
          value={value}
          onSelect={(next) => {
            onChange(next);
            close();
          }}
        />
      )}
    </InlinePicker>
  );
}
