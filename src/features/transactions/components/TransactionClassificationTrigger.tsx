"use client";

import { forwardRef } from "react";
import { ChevronRight } from "lucide-react";

import {
  FIELD_SURFACE_CLASS_NAME,
  useFieldControlProps,
} from "@/components/ui/form/fieldControl";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { cn } from "@/lib/utils";
import { displayColor } from "@/lib/displayColor";

import type { TransactionCategoryOption, TransactionTagOption } from "../types";

interface TransactionClassificationTriggerProps {
  // Id, popis a chybu dodá `Field` (MOD1f); vlastní hodnoty mají přednost.
  id?: string;

  category: TransactionCategoryOption | null;

  tags: readonly TransactionTagOption[];

  onOpen: () => void;

  disabled?: boolean;
  ariaDescribedBy?: string;
}

function getTagCountLabel(count: number): string {
  if (count === 0) {
    return "Bez štítků";
  }

  if (count === 1) {
    return "1 štítek";
  }

  if (count >= 2 && count <= 4) {
    return `${count} štítky`;
  }

  return `${count} štítků`;
}

const TransactionClassificationTrigger = forwardRef<
  HTMLButtonElement,
  TransactionClassificationTriggerProps
>(function TransactionClassificationTrigger(
  { id, category, tags, onOpen, disabled = false, ariaDescribedBy },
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
          {category?.label ?? "Vybrat kategorii"}
        </span>

        <span className="mt-1 flex min-w-0 items-center gap-2">
          {tags.length > 0 && (
            <span aria-hidden="true" className="flex shrink-0 -space-x-1">
              {tags.slice(0, 4).map((tag) => (
                <span
                  key={tag.id}
                  style={{ backgroundColor: displayColor(tag.color) }}
                  className="
                          size-3 rounded-full
                          ring-2 ring-surface-subtle
                        "
                />
              ))}
            </span>
          )}

          <span className="truncate text-xs font-semibold text-foreground-muted">
            {getTagCountLabel(tags.length)}

            {category?.archived && " · Kategorie je archivovaná"}
          </span>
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

TransactionClassificationTrigger.displayName =
  "TransactionClassificationTrigger";

export default TransactionClassificationTrigger;
