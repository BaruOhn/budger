"use client";

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export interface OptionListItem<T extends string> {
  value: T;
  label: string;
}

/**
 * Výběr jedné z několika voleb ve stylu aplikace (místo nativního
 * `<select>`, jehož systémový seznam nejde nastylovat) – např. opakování
 * pravidelné platby. Stejné řádky jako seznam kategorií: vybraná volba
 * s obrysem a fajfkou. `compact` je menší řádek pro nabídku v řádku
 * importu.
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
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={compact ? "space-y-1" : "space-y-2"}
    >
      {options.map((option) => {
        const isSelected = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex w-full items-center justify-between gap-3 text-left font-semibold text-foreground",
              compact
                ? "min-h-10 rounded-2xl px-3 text-sm"
                : "min-h-16 rounded-3xl px-4 text-base",
              "transition-[background-color,box-shadow] hover:bg-surface-hover",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring",
              isSelected
                ? "bg-primary-subtle ring-2 ring-inset ring-primary"
                : "bg-surface-subtle",
            )}
          >
            {option.label}

            {isSelected && (
              <Check
                size={compact ? 16 : 20}
                aria-hidden="true"
                className="shrink-0 text-primary"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
