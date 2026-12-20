"use client";

import { CalendarDays, ChevronDown } from "lucide-react";

import Calendar from "@/components/ui/Calendar";
import InlinePicker from "@/components/ui/InlinePicker";
import { formatDateOnlyShort } from "@/lib/date-label";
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
            /*
             * Vedlejší údaj (FE-27): tlumený text bez podkladu, aby
             * nepřebíjel kategorii. Že jde o výběr, říká šipka (holý text
             * bez ní testeři za pole nepovažovali) a podklad při najetí.
             * Záporný okraj srovná text s názvem nad ním.
             */
            "-ml-1.5 flex items-center gap-1 rounded-full px-1.5 py-0.5",
            "font-bold tabular-nums text-foreground-muted transition-colors",
            "hover:bg-surface-hover hover:text-foreground",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
            "disabled:cursor-not-allowed disabled:opacity-60",
          )}
        >
          <CalendarDays size={12} aria-hidden="true" />
          {text}
          <ChevronDown size={12} aria-hidden="true" className="opacity-60" />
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
