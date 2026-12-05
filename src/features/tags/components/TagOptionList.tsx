"use client";

import { cn } from "@/lib/utils";

import TagBadge from "./TagBadge";

export interface TagOption {
  id: string;
  label: string;
  color: string;
  archived: boolean;
}

/**
 * Výběr štítků (rozhodnutí 25, MOD1c): štítky jako klikací odznaky,
 * vybrané zvýrazněné rámečkem. Archivovaný štítek jde jen odebrat.
 */
export default function TagOptionList({
  tags,
  selectedIds,
  onToggle,
}: {
  tags: readonly TagOption[];
  selectedIds: readonly string[];
  onToggle: (tagId: string) => void;
}) {
  if (tags.length === 0) {
    return (
      <p className="text-sm font-medium text-foreground-muted">
        V peněžence zatím nejsou žádné aktivní štítky.
      </p>
    );
  }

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
            title={
              tag.archived ? "Archivovaný štítek lze pouze odebrat" : undefined
            }
            className={cn(
              "rounded-3xl p-1 transition-[background-color,box-shadow,opacity] hover:bg-surface-hover",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring",
              isSelected
                ? "bg-primary-subtle ring-2 ring-inset ring-primary"
                : "opacity-75 hover:opacity-100",
              tag.archived && "opacity-60",
            )}
          >
            <span className="flex flex-col items-start gap-1">
              <TagBadge
                label={tag.label}
                color={tag.color}
                archived={tag.archived}
                holeClassName={isSelected ? "bg-primary-subtle" : "bg-surface"}
              />

              {tag.archived && (
                <span className="px-2 text-[9px] font-black uppercase tracking-wider text-foreground-muted">
                  Archivováno
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
