"use client";

import { forwardRef } from "react";

import { ChevronRight } from "lucide-react";

import {
  FIELD_SURFACE_CLASS_NAME,
  useFieldControlProps,
} from "@/components/ui/form/fieldControl";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { cn } from "@/lib/utils";

import type { CategorySelectOption } from "../types";

interface RecurringCategoryTriggerProps {
  // Id, popis a chybu dodá `Field` (MOD1f); vlastní hodnoty mají přednost.
  id?: string;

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
  const fieldProps = useFieldControlProps({
    id,
    "aria-describedby": ariaDescribedBy,
  });

  return (
    <button
      ref={ref}
      {...fieldProps}
      type="button"
      disabled={disabled}
      onClick={onOpen}
      // Tlačítko je samo šedou plochou pole (MOD1f).
      className={cn(
        FIELD_SURFACE_CLASS_NAME,
        "flex items-center gap-3 text-left",
      )}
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
