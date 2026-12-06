"use client";

import { Check, ChevronDown } from "lucide-react";

import InlinePicker from "@/components/ui/InlinePicker";
import { formatMonthTitle } from "@/lib/history/monthPicker";
import type { HistoryMonthOption, MonthKey } from "@/lib/history/period";
import { cn } from "@/lib/utils";

import {
  useMonthNavigation,
  type SearchParamsSnapshot,
} from "./useMonthNavigation";

interface MonthDropdownProps {
  value: MonthKey;
  options: HistoryMonthOption[];
  searchParams?: SearchParamsSnapshot;
  // Název stránky na začátku nadpisu („Přehled“).
  pageTitle: string;

  // Předložka před měsícem: „Přehled za prosinec“, „Rozpočty na prosinec“.
  preposition: "za" | "na";
}

/**
 * Měsíc jako součást nadpisu stránky (UX2-3): „Přehled za prosinec ⌄“.
 * Celý nadpis se šipkou je tlačítko, které otevře souvislý seznam
 * měsíců s aktuálním nahoře. Vykresluje se uvnitř `<h1>` (`PageHeader`
 * `titleMonth`), čtečka tak slyší celý nadpis i tlačítko.
 *
 * Dřív byl měsíc samostatnou „pilulkou“ vedle nadpisu s průhledným
 * nativním `<select>` – systémový seznam do aplikace nezapadal.
 */
export default function MonthDropdown({
  value,
  options,
  searchParams = {},
  pageTitle,
  preposition,
}: MonthDropdownProps) {
  const { month, navigateToMonth } = useMonthNavigation(value, searchParams);

  // Nabídka začíná aktuálním měsícem (nejnovější v historii).
  const currentMonth = options[0]?.value ?? month;

  const title = formatMonthTitle(month, currentMonth);

  return (
    // Celý nadpis je tlačítko – nabídku otevře klik kamkoli na něj.
    <InlinePicker
      label="Výběr měsíce"
      renderTrigger={(triggerProps) => (
        <button
          {...triggerProps}
          type="button"
          aria-label={`${pageTitle} ${preposition} ${title}. Změnit měsíc`}
          className={cn(
            "inline-flex max-w-full items-center gap-1 rounded-2xl text-left align-baseline",
            "transition-colors hover:text-primary",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
          )}
        >
          <span className="truncate">
            {pageTitle} {preposition} {title}
          </span>
          <ChevronDown
            aria-hidden="true"
            className="size-[0.8em] shrink-0 text-foreground-muted"
            strokeWidth={2.5}
          />
        </button>
      )}
    >
      {(close) => (
        <div
          role="radiogroup"
          aria-label="Měsíc"
          className="space-y-1 p-1 text-base font-bold tracking-normal"
        >
          {options.map((option) => {
            const isSelected = option.value === month;

            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  navigateToMonth(option.value);
                  close();
                }}
                className={cn(
                  "flex min-h-10 w-full items-center gap-2 rounded-2xl px-3 text-left text-sm",
                  "transition-colors hover:bg-surface-hover",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring",
                  isSelected
                    ? "bg-primary-subtle text-primary"
                    : "text-foreground",
                )}
              >
                <span className="flex-1">{option.label}</span>

                {option.value === currentMonth && (
                  <span className="text-xs font-semibold text-foreground-muted">
                    Aktuální
                  </span>
                )}

                {isSelected && (
                  <Check size={16} aria-hidden="true" className="shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </InlinePicker>
  );
}
