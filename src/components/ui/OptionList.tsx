"use client";

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

export interface OptionListItem<T extends string> {
  value: T;
  label: string;

  // Drobná poznámka vpravo (např. „Aktuální“ u měsíce).
  hint?: string;
}

/*
 * Vzhled řádku volby – sdílí ho i seznamy, jejichž řádky jsou odkazy
 * s ikonou (výběr peněženky), aby všechny výběry vypadaly stejně.
 */
export function optionRowClassName(isSelected: boolean, compact: boolean) {
  return cn(
    "flex w-full items-center gap-2 rounded-inner px-3 text-left",
    compact ? [TEXT.text, "min-h-10"] : [TEXT.field, "min-h-12"],
    "transition-colors hover:bg-surface-hover",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring",
    isSelected ? "bg-primary-subtle text-primary" : "text-foreground",
  );
}

/**
 * Výběr jedné z několika voleb – jediný vzhled seznamu voleb v aplikaci
 * (výběr měsíce v nadpisu, banka v importu, opakování, zdrojová
 * peněženka, filtr kategorie, připnutí na Přehled). Řádky bez vlastního
 * podkladu, při najetí jemně zvýrazněné; vybraná volba fialově s fajfkou.
 *
 * `compact` je menší řádek pro vyskakovací nabídku, bez něj vyšší řádek
 * pro dílčí pohled okna.
 */
export default function OptionList<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  compact = false,
}: {
  options: readonly OptionListItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  compact?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className="space-y-1">
      {options.map((option) => {
        const isSelected = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onChange(option.value)}
            className={optionRowClassName(isSelected, compact)}
          >
            <span className="min-w-0 flex-1 truncate">{option.label}</span>

            {option.hint && (
              <span className={cn(TEXT.caption, "shrink-0")}>
                {option.hint}
              </span>
            )}

            {isSelected && (
              <Check
                size={compact ? 16 : 18}
                aria-hidden="true"
                className="shrink-0"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
