"use client";

import { useState } from "react";

import { Check } from "lucide-react";

import { optionRowClassName } from "@/components/ui/OptionList";
import SearchField from "@/components/ui/SearchField";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import { filterTagOptions, TAG_SEARCH_MIN_COUNT } from "../filter-tag-options";
import TagBadge from "./TagBadge";

export interface TagOption {
  id: string;
  label: string;
  color: string;
  archived: boolean;
}

/**
 * Výběr štítků (20. 12. 2026): řádky pod sebou podle abecedy jako
 * ostatní seznamy voleb, vybrané fialově s fajfkou. Dřív byly visačky
 * vedle sebe a v delším seznamu se špatně hledalo. Od devíti štítků je
 * nad seznamem pole Hledat, které při posouvání zůstává nahoře.
 *
 * Vybraných může být víc, proto `checkbox`. Archivovaný štítek jde jen
 * odebrat. `compact` je menší řádek pro nabídku v řádku importu.
 */
export default function TagOptionList({
  tags,
  selectedIds,
  onToggle,
  compact = false,
}: {
  tags: readonly TagOption[];
  selectedIds: readonly string[];
  onToggle: (tagId: string) => void;
  compact?: boolean;
}) {
  const [query, setQuery] = useState("");

  if (tags.length === 0) {
    return (
      <p className={cn(TEXT.text, "text-foreground-muted")}>
        V peněžence zatím nejsou žádné aktivní štítky.
      </p>
    );
  }

  const hasSearch = tags.length >= TAG_SEARCH_MIN_COUNT;

  const visibleTags = filterTagOptions(tags, hasSearch ? query : "");

  return (
    <div>
      {hasSearch && (
        /*
         * Záporné okraje překryjí odsazení okna i nabídky, aby nad polem
         * při posouvání neprosvítaly řádky.
         */
        <div
          className={cn(
            "sticky z-10 bg-surface pb-2",
            compact ? "-top-2 -mx-2 -mt-2 px-2 pt-2" : "-top-1 -mx-1 -mt-1 p-1",
          )}
        >
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Hledat štítek"
            ariaLabel="Hledat štítek"
          />
        </div>
      )}

      <div role="group" aria-label="Štítky" className="space-y-1">
        {visibleTags.map((tag) => {
          const isSelected = selectedIds.includes(tag.id);

          return (
            <button
              key={tag.id}
              type="button"
              role="checkbox"
              aria-checked={isSelected}
              onClick={() => onToggle(tag.id)}
              title={
                tag.archived
                  ? "Archivovaný štítek lze pouze odebrat"
                  : undefined
              }
              className={cn(
                optionRowClassName(isSelected, compact),
                // Řádek s fokusem nezůstane schovaný pod polem Hledat.
                hasSearch && "scroll-mt-14",
              )}
            >
              <span className="flex min-w-0 flex-1">
                <TagBadge
                  label={tag.label}
                  color={tag.color}
                  archived={tag.archived}
                />
              </span>

              {tag.archived && (
                <span className={cn(TEXT.caption, "shrink-0")}>
                  Archivováno
                </span>
              )}

              {isSelected && (
                <Check
                  size={compact ? 16 : 18}
                  aria-hidden="true"
                  className="shrink-0"
                />
              )}
            </button>
          );
        })}
      </div>

      {visibleTags.length === 0 && (
        <p
          role="status"
          className={cn(TEXT.text, "px-3 py-2 text-foreground-muted")}
        >
          Žádný štítek neodpovídá hledání.
        </p>
      )}
    </div>
  );
}
