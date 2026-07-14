// src/features/categories/components/CategoryIconPicker.tsx

"use client";

import {
  useMemo,
  useState,
} from "react";

import {
  Search,
} from "lucide-react";

import { cn } from "@/lib/utils";

import {
  CATEGORY_ICON_GROUP_LABELS,
  CATEGORY_ICON_PRESET,
  getCategoryIconDefinition,
  type CategoryIconGroup,
  type CategoryIconId,
} from "../category-icon-preset";

import CategoryIcon from "./CategoryIcon";

interface CategoryIconPickerProps {
  value: CategoryIconId;
  color: string;
  onChange: (
    value: CategoryIconId,
  ) => void;
}

function normalizeSearchValue(
  value: string,
): string {
  return value
    .toLocaleLowerCase("cs-CZ")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export default function CategoryIconPicker({
  value,
  color,
  onChange,
}: CategoryIconPickerProps) {
  const [search, setSearch] =
    useState("");

  const selectedIcon =
    getCategoryIconDefinition(value);

  const filteredIcons = useMemo(() => {
    const normalizedQuery =
      normalizeSearchValue(
        search.trim(),
      );

    if (!normalizedQuery) {
      return CATEGORY_ICON_PRESET;
    }

    return CATEGORY_ICON_PRESET.filter(
      (item) => {
        const searchable =
          normalizeSearchValue(
            [
              item.label,
              item.id,
              ...item.keywords,
            ].join(" "),
          );

        return searchable.includes(
          normalizedQuery,
        );
      },
    );
  }, [search]);

  return (
    <fieldset className="space-y-4">
      <legend className="text-sm font-extrabold text-foreground-muted">
        Ikona
      </legend>

      <div className="flex items-center gap-3 rounded-3xl bg-surface-subtle p-3">
        <CategoryIcon
          icon={value}
          color={color}
          size={42}
        />

        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-foreground-muted">
            Vybraná ikona
          </p>

          <p className="truncate font-extrabold text-foreground">
            {selectedIcon.label}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 rounded-3xl bg-surface-subtle px-4 py-3">
        <Search
          size={18}
          className="shrink-0 text-foreground-muted"
          aria-hidden
        />

        <input
          type="search"
          value={search}
          onChange={(event) =>
            setSearch(
              event.target.value,
            )
          }
          placeholder="Hledat ikonu"
          className="
            min-w-0 flex-1
            bg-transparent
            text-sm font-bold
            text-foreground
            outline-none
            placeholder:text-foreground-disabled
          "
        />
      </div>

      <div
        className="
          max-h-80
          space-y-6
          overflow-y-auto
          rounded-3xl
          bg-surface-subtle
          p-4
        "
        role="radiogroup"
        aria-label="Ikona kategorie"
      >
        {(
          Object.entries(
            CATEGORY_ICON_GROUP_LABELS,
          ) as Array<
            [
              CategoryIconGroup,
              string,
            ]
          >
        ).map(
          ([group, groupLabel]) => {
            const groupIcons =
              filteredIcons.filter(
                (item) =>
                  item.group === group,
              );

            if (
              groupIcons.length === 0
            ) {
              return null;
            }

            return (
              <section key={group}>
                <h3 className="mb-3 text-xs font-black uppercase tracking-[0.12em] text-foreground-muted">
                  {groupLabel}
                </h3>

                <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
                  {groupIcons.map(
                    (item) => {
                      const isSelected =
                        value === item.id;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          aria-label={item.label}
                          title={item.label}
                          onClick={() => onChange(item.id)}
                          className={cn(
                            "flex aspect-square items-center justify-center",
                            "rounded-2xl",
                            "transition-[background-color,transform,box-shadow]",
                            "hover:scale-105 hover:bg-surface-hover",
                            "focus-visible:outline-none",
                            "focus-visible:ring-2 focus-visible:ring-focus-ring",
                            isSelected
                              ? "bg-primary-subtle ring-2 ring-primary"
                              : "bg-transparent",
                          )}
                        >
                          <CategoryIcon
                            icon={item.id}
                            color={color}
                            size={36}
                          />
                        </button>
                      );
                    },
                  )}
                </div>
              </section>
            );
          },
        )}

        {filteredIcons.length === 0 && (
          <p className="py-6 text-center text-sm font-bold text-foreground-muted">
            Žádná odpovídající
            ikona.
          </p>
        )}
      </div>
    </fieldset>
  );
}