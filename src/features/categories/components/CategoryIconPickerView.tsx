"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import EmptyState from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";

import {
  CATEGORY_ICON_GROUP_LABELS,
  CATEGORY_ICON_PRESET,
  type CategoryIconGroup,
  type CategoryIconId,
} from "../category-icon-preset";

import CategoryIcon from "./CategoryIcon";
import { TEXT } from "@/components/ui/typography";

interface CategoryIconPickerViewProps {
  value: CategoryIconId;
  color: string;
  onChange: (value: CategoryIconId) => void;
}

function normalizeSearchValue(value: string): string {
  return value
    .toLocaleLowerCase("cs-CZ")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export default function CategoryIconPickerView({
  value,
  color,
  onChange,
}: CategoryIconPickerViewProps) {
  const [search, setSearch] = useState("");

  const filteredIcons = useMemo(() => {
    const normalizedQuery = normalizeSearchValue(search.trim());

    if (!normalizedQuery) {
      return CATEGORY_ICON_PRESET;
    }

    return CATEGORY_ICON_PRESET.filter((item) => {
      const searchable = normalizeSearchValue(
        [item.label, item.id, ...item.keywords].join(" "),
      );

      return searchable.includes(normalizedQuery);
    });
  }, [search]);

  /*
   * Ikony po skupinách (FE-25) v pořadí `CATEGORY_ICON_GROUP_LABELS`;
   * při hledání zůstanou jen skupiny se shodou.
   */
  const iconGroups = useMemo(
    () =>
      (Object.keys(CATEGORY_ICON_GROUP_LABELS) as CategoryIconGroup[])
        .map((group) => ({
          group,
          label: CATEGORY_ICON_GROUP_LABELS[group],
          icons: filteredIcons.filter((item) => item.group === group),
        }))
        .filter((group) => group.icons.length > 0),
    [filteredIcons],
  );

  return (
    <div className="min-w-0">
      {/*
       * Vyhledávání zůstane viditelné,
       * zatímco scrolluje standardní
       * tělo modalu.
       */}
      <div className="sticky top-0 z-10 bg-surface pb-4">
        <div
          className={cn(
            "flex items-center gap-3",
            "rounded-3xl",
            "bg-surface-subtle",
            "px-4 py-3",
            "transition-[background-color,box-shadow]",
            "focus-within:bg-surface-hover",
            "focus-within:ring-2",
            "focus-within:ring-inset",
            "focus-within:ring-focus-ring",
          )}
        >
          <Search
            size={18}
            aria-hidden="true"
            className="shrink-0 text-foreground-muted"
          />

          <input
            type="search"
            value={search}
            autoFocus
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Hledat ikonu"
            aria-label="Hledat ikonu kategorie"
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
      </div>

      {filteredIcons.length > 0 ? (
        <div
          role="radiogroup"
          aria-label="Ikona kategorie"
          className="flex min-w-0 flex-col gap-5 pb-1"
        >
          {iconGroups.map(({ group, label, icons }) => (
            <div
              key={group}
              role="group"
              aria-labelledby={`icon-group-${group}`}
            >
              <h3
                id={`icon-group-${group}`}
                className={cn(TEXT.strong, "text-foreground-muted mb-2 px-1")}
              >
                {label}
              </h3>

              <div className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(3.75rem,1fr))] gap-2">
                {icons.map((item) => {
                  const isSelected = value === item.id;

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
                        "mx-auto flex size-14",
                        "items-center justify-center",
                        "rounded-2xl",
                        "transition-[background-color,transform,box-shadow]",
                        "hover:bg-surface-hover",
                        "focus-visible:outline-none",
                        "focus-visible:ring-2",
                        "focus-visible:ring-inset",
                        "focus-visible:ring-focus-ring",

                        isSelected
                          ? [
                              "bg-primary-subtle",
                              "ring-2",
                              "ring-inset",
                              "ring-primary",
                            ]
                          : "bg-transparent",
                      )}
                    >
                      <CategoryIcon icon={item.id} color={color} size={38} />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState description="Žádná odpovídající ikona." />
      )}
    </div>
  );
}
