"use client";

import { Check } from "lucide-react";

import CategoryIcon from "@/features/categories/components/CategoryIcon";

import { cn } from "@/lib/utils";

import type { CategorySelectOption } from "../types";

interface RecurringCategoryViewProps {
  categories: readonly CategorySelectOption[];

  value: string;

  onChange: (categoryId: string) => void;
}

export default function RecurringCategoryView({
  categories,
  value,
  onChange,
}: RecurringCategoryViewProps) {
  if (categories.length === 0) {
    return (
      <div
        className="
          rounded-3xl
          bg-surface-subtle
          px-5 py-12
          text-center
        "
      >
        <p className="font-black text-foreground">Žádné dostupné kategorie</p>

        <p className="mt-2 text-sm font-medium text-foreground-muted">
          Pro tento typ pravidelné platby zatím není vytvořená žádná aktivní
          kategorie.
        </p>
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Kategorie pravidelné platby"
      className="space-y-2"
    >
      {categories.map((category) => {
        const isSelected = category.id === value;

        return (
          <button
            key={category.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onChange(category.id)}
            className={cn(
              "flex min-h-16 w-full",
              "items-center gap-3",
              "rounded-3xl",
              "px-4 py-3",
              "text-left",

              "transition-[background-color,box-shadow]",
              "hover:bg-surface-hover",
              "focus-visible:outline-none",
              "focus-visible:ring-2",
              "focus-visible:ring-inset",
              "focus-visible:ring-focus-ring",

              isSelected
                ? ["bg-primary-subtle", "ring-2", "ring-inset", "ring-primary"]
                : "bg-surface-subtle",
            )}
          >
            <CategoryIcon
              icon={category.icon}
              color={category.color}
              size={38}
            />

            <span className="min-w-0 flex-1">
              <span className="block truncate font-extrabold text-foreground">
                {category.name}
              </span>
            </span>

            {isSelected && (
              <Check
                size={20}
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
