"use client";

import { Check, Shapes } from "lucide-react";

import EmptyState from "@/components/ui/EmptyState";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import type { CategoryPickerOption } from "../types";
import CategoryIcon from "./CategoryIcon";

/**
 * Vykreslí výběr jedné kategorie pro okno transakce, pravidelné platby
 * a import.
 *
 * `compact` je menší řádek pro nabídku v řádku importu.
 */
export default function CategoryOptionList({
  categories,
  value,
  onChange,
  ariaLabel,
  emptyDescription,
  compact = false,
}: {
  categories: readonly CategoryPickerOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  emptyDescription: string;
  compact?: boolean;
}) {
  if (categories.length === 0) {
    return (
      <EmptyState
        icon={Shapes}
        title="Žádné dostupné kategorie"
        description={emptyDescription}
      />
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={compact ? "space-y-1" : "space-y-2"}
    >
      {categories.map((category) => {
        const isSelected = category.value === value;

        return (
          <button
            key={category.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            disabled={category.disabled}
            onClick={() => onChange(category.value)}
            className={cn(
              "flex w-full items-center text-left",
              "transition-[background-color,box-shadow,opacity] hover:bg-surface-hover",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring",
              "disabled:cursor-not-allowed disabled:opacity-50",
              /*
               * V nabídce importu vypadá jako ostatní seznamy voleb
               * (`OptionList`), v okně jako dlaždice pole formuláře.
               */
              compact
                ? cn(
                    "min-h-10 gap-2 rounded-inner px-3 py-1.5",
                    isSelected && "bg-primary-subtle text-primary",
                  )
                : cn(
                    "min-h-16 gap-3 rounded-surface px-4 py-3",
                    isSelected
                      ? "bg-primary-subtle ring-2 ring-inset ring-primary"
                      : "bg-surface-subtle",
                  ),
            )}
          >
            <CategoryIcon
              icon={category.icon}
              color={category.color}
              size={compact ? 24 : 38}
            />

            <span className="min-w-0 flex-1">
              <span
                className={cn(
                  "block truncate",
                  compact
                    ? [TEXT.text, !isSelected && "text-foreground"]
                    : [TEXT.item, "text-foreground"],
                )}
              >
                {category.label}
              </span>

              {category.description && (
                <span className={cn(TEXT.caption, "mt-0.5 block truncate")}>
                  {category.description}
                </span>
              )}

              {category.archived && (
                <span
                  className={cn(
                    TEXT.label,
                    "mt-1 inline-flex rounded-full bg-surface-active px-2 py-0.5",
                  )}
                >
                  Archivováno
                </span>
              )}
            </span>

            {isSelected && (
              <Check
                size={compact ? 16 : 20}
                aria-hidden="true"
                className={cn("shrink-0", !compact && "text-primary")}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
