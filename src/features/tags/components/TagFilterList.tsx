"use client";

import { cn } from "@/lib/utils";

import type { TagOption } from "../types";
import TagBadge, { TAG_FOCUS_CLASS } from "./TagBadge";

/**
 * Vykreslí filtr štítků pod legendou grafu jako klikací visačky.
 *
 * Stav ukazuje sám štítek: nevybraný je tlumený, vybraný má plnou barvu.
 */
export default function TagFilterList({
  tags,
  selectedIds,
  onToggle,
}: {
  tags: readonly TagOption[];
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
            <TagBadge label={tag.name} color={tag.color} />
          </button>
        );
      })}
    </div>
  );
}
