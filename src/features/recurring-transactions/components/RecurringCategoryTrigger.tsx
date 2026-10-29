"use client";

import { forwardRef } from "react";

import { ChevronRight } from "lucide-react";

import CategoryIcon from "@/features/categories/components/CategoryIcon";

import type { CategorySelectOption } from "../types";

interface RecurringCategoryTriggerProps {
  id: string;

  category: CategorySelectOption | null;

  onOpen: () => void;

  disabled?: boolean;
  ariaDescribedBy?: string;
}

const RecurringCategoryTrigger = forwardRef<
  HTMLButtonElement,
  RecurringCategoryTriggerProps
>(function RecurringCategoryTrigger(
  { id, category, onOpen, disabled = false, ariaDescribedBy },
  ref,
) {
  return (
    <button
      ref={ref}
      id={id}
      type="button"
      disabled={disabled}
      aria-describedby={ariaDescribedBy}
      onClick={onOpen}
      className="
            flex min-h-12 w-full min-w-0
            items-center gap-3
            bg-transparent
            pr-1
            text-left
            outline-none
            disabled:cursor-not-allowed
            disabled:opacity-60
          "
    >
      {category ? (
        <CategoryIcon icon={category.icon} color={category.color} size={36} />
      ) : (
        <span
          aria-hidden="true"
          className="
                flex size-9 shrink-0
                items-center justify-center
                rounded-full
                bg-surface-active
                text-lg font-black
                text-foreground-muted
              "
        >
          ?
        </span>
      )}

      <span className="min-w-0 flex-1">
        <span
          className={
            category
              ? "block truncate font-extrabold text-foreground"
              : "block truncate font-bold text-foreground-muted"
          }
        >
          {category?.name ?? "Vybrat kategorii"}
        </span>
      </span>

      <span className="shrink-0 text-sm font-black text-primary">Změnit</span>

      <ChevronRight
        size={18}
        aria-hidden="true"
        className="shrink-0 text-primary"
      />
    </button>
  );
});

RecurringCategoryTrigger.displayName = "RecurringCategoryTrigger";

export default RecurringCategoryTrigger;
