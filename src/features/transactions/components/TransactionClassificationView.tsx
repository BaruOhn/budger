"use client";

import { Check } from "lucide-react";

import CategoryIcon from "@/features/categories/components/CategoryIcon";
import TagBadge from "@/features/tags/components/TagBadge";

import { cn } from "@/lib/utils";

import type { TransactionCategoryOption, TransactionTagOption } from "../types";

interface TransactionClassificationViewProps {
  categories: readonly TransactionCategoryOption[];
  categoryId: string;

  tags: readonly TransactionTagOption[];
  selectedTagIds: readonly string[];

  onCategoryChange: (categoryId: string) => void;

  onTagToggle: (tagId: string) => void;
}

export default function TransactionClassificationView({
  categories,
  categoryId,

  tags,
  selectedTagIds,

  onCategoryChange,
  onTagToggle,
}: TransactionClassificationViewProps) {
  return (
    <div className="min-w-0 space-y-8">
      <section>
        <div className="mb-3 flex items-center justify-between gap-4">
          <h3 className="text-sm font-extrabold text-foreground-muted">
            Kategorie{" "}
            <span aria-hidden="true" className="text-danger">
              *
            </span>
          </h3>

          <span className="text-xs font-semibold text-foreground-muted">
            Vyberte jednu
          </span>
        </div>

        {categories.length > 0 ? (
          <div
            role="radiogroup"
            aria-label="Kategorie transakce"
            className="space-y-2"
          >
            {categories.map((category) => {
              const isSelected = category.value === categoryId;

              return (
                <button
                  key={category.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={category.disabled}
                  onClick={() => onCategoryChange(category.value)}
                  className={cn(
                    "flex min-h-16 w-full",
                    "items-center gap-3",
                    "rounded-3xl",
                    "px-4 py-3",
                    "text-left",

                    "transition-[background-color,box-shadow,opacity]",
                    "hover:bg-surface-hover",
                    "focus-visible:outline-none",
                    "focus-visible:ring-2",
                    "focus-visible:ring-inset",
                    "focus-visible:ring-focus-ring",

                    "disabled:cursor-not-allowed",
                    "disabled:opacity-50",

                    isSelected
                      ? [
                          "bg-primary-subtle",
                          "ring-2",
                          "ring-inset",
                          "ring-primary",
                        ]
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
                      {category.label}
                    </span>

                    {category.description && (
                      <span className="mt-0.5 block truncate text-xs font-semibold text-foreground-muted">
                        {category.description}
                      </span>
                    )}

                    {category.archived && (
                      <span
                        className="
                            mt-1 inline-flex
                            rounded-full
                            bg-surface-active
                            px-2 py-0.5
                            text-[10px] font-black
                            uppercase tracking-wider
                            text-foreground-muted
                          "
                      >
                        Archivováno
                      </span>
                    )}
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
        ) : (
          <p
            className="
              rounded-3xl
              bg-surface-subtle
              px-4 py-8
              text-center
              text-sm font-bold
              text-foreground-muted
            "
          >
            Pro tento typ transakce nejsou dostupné žádné kategorie.
          </p>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-4">
          <h3 className="text-sm font-extrabold text-foreground-muted">
            Štítky
          </h3>

          <span className="text-xs font-semibold text-foreground-muted">
            Volitelné
          </span>
        </div>

        {tags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => {
              const isSelected = selectedTagIds.includes(tag.id);

              return (
                <button
                  key={tag.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onTagToggle(tag.id)}
                  title={
                    tag.archived
                      ? "Archivovaný štítek lze pouze odebrat"
                      : undefined
                  }
                  className={cn(
                    "rounded-3xl p-1",
                    "transition-[background-color,box-shadow,opacity]",
                    "hover:bg-surface-hover",
                    "focus-visible:outline-none",
                    "focus-visible:ring-2",
                    "focus-visible:ring-inset",
                    "focus-visible:ring-focus-ring",

                    isSelected && [
                      "bg-primary-subtle",
                      "ring-2",
                      "ring-inset",
                      "ring-primary",
                    ],

                    !isSelected && "opacity-75 hover:opacity-100",

                    tag.archived && "opacity-60",
                  )}
                >
                  <span className="flex flex-col items-start gap-1">
                    <TagBadge
                      label={tag.label}
                      color={tag.color}
                      archived={tag.archived}
                      holeClassName={
                        isSelected ? "bg-primary-subtle" : "bg-surface"
                      }
                    />

                    {tag.archived && (
                      <span
                        className="
                          px-2
                          text-[9px] font-black
                          uppercase tracking-wider
                          text-foreground-muted
                        "
                      >
                        Archivováno
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-sm font-semibold text-foreground-muted">
            V peněžence zatím nejsou žádné aktivní štítky.
          </p>
        )}
      </section>
    </div>
  );
}
