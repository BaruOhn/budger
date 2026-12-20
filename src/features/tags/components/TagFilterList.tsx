"use client";

import { cn } from "@/lib/utils";

import TagBadge, { TAG_FOCUS_CLASS } from "./TagBadge";

/**
 * Filtr štítků pod legendou grafu: štítky vedle sebe jako klikací
 * visačky. Tlačítko nemá vlastní podklad – stav ukazuje sám štítek:
 * nevybraný je tlumený, při najetí zesílí, vybraný má plnou barvu.
 * Přiřazení štítků ve formulářích je seznam řádků (`TagOptionList`).
 */
export default function TagFilterList({
  tags,
  selectedIds,
  onToggle,
}: {
  tags: readonly { id: string; label: string; color: string }[];
  selectedIds: readonly string[];
  onToggle: (tagId: string) => void;
}) {
  return (
    <div role="group" aria-label="Štítky" className="flex flex-wrap gap-2">
      {tags.map((tag) => {
        const isSelected = selectedIds.includes(tag.id);

        return (
          <button
            key={tag.id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onToggle(tag.id)}
            className={cn(
              "transition-[opacity,filter]",
              TAG_FOCUS_CLASS,
              !isSelected && "opacity-50 hover:opacity-80",
            )}
          >
            <TagBadge label={tag.label} color={tag.color} />
          </button>
        );
      })}
    </div>
  );
}
