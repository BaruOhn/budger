// src/features/categories/components/CategoryIconPicker.tsx

"use client";

import { forwardRef } from "react";
import { ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

import {
  getCategoryIconDefinition,
  type CategoryIconId,
} from "../category-icon-preset";

import CategoryIcon from "./CategoryIcon";

interface CategoryIconPickerProps {
  value: CategoryIconId;
  color: string;
  onOpen: () => void;
  disabled?: boolean;
}

const CategoryIconPicker = forwardRef<
  HTMLButtonElement,
  CategoryIconPickerProps
>(function CategoryIconPicker({ value, color, onOpen, disabled = false }, ref) {
  const selectedIcon = getCategoryIconDefinition(value);

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3">
      <legend className="text-sm font-extrabold text-foreground-muted">
        Ikona
      </legend>

      <button
        ref={ref}
        type="button"
        onClick={onOpen}
        disabled={disabled}
        aria-label={`Změnit ikonu. Aktuálně vybrána ${selectedIcon.label}.`}
        className={cn(
          "flex min-h-16 w-full min-w-0",
          "items-center gap-3",
          "rounded-3xl",
          "bg-surface-subtle",
          "px-4 py-3",
          "text-left",
          "transition-[background-color,box-shadow]",
          "hover:bg-surface-hover",
          "focus-visible:outline-none",
          "focus-visible:ring-2",
          "focus-visible:ring-inset",
          "focus-visible:ring-focus-ring",
          "disabled:cursor-not-allowed",
          "disabled:opacity-60",
        )}
      >
        <CategoryIcon icon={value} color={color} size={38} />

        <span className="min-w-0 flex-1">
          <span className="block truncate font-extrabold text-foreground">
            {selectedIcon.label}
          </span>
        </span>

        <span className="shrink-0 text-sm font-black text-primary">Změnit</span>

        <ChevronRight
          size={18}
          aria-hidden="true"
          className="shrink-0 text-primary"
        />
      </button>
    </fieldset>
  );
});

CategoryIconPicker.displayName = "CategoryIconPicker";

export default CategoryIconPicker;
