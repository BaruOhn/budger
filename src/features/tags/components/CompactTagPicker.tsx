"use client";

import { Plus, X } from "lucide-react";

import { FOCUS_RING } from "@/components/ui/focus-ring";
import InlinePicker from "@/components/ui/InlinePicker";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import TagBadge, { TAG_FOCUS_CLASS } from "./TagBadge";
import TagOptionList, { type TagOption } from "./TagOptionList";

interface CompactTagPickerProps {
  selectedTagIds: string[];
  // Jen aktivní štítky, archivovaný nejde nově přiřadit.
  tags: Omit<TagOption, "archived">[];
  disabled: boolean;
  onToggle: (tagId: string) => void;
}

/**
 * Vykreslí přiřazené štítky jako malé visačky s křížkem a tlačítko pro
 * výběr dalších. Je určený pro řádek v kontrole importu, kde je málo místa.
 */
export default function CompactTagPicker({
  selectedTagIds,
  tags,
  disabled,
  onToggle,
}: CompactTagPickerProps) {
  if (tags.length === 0) {
    return null;
  }

  const selectedTags = tags.filter((tag) => selectedTagIds.includes(tag.id));

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      {selectedTags.map((tag) => (
        <button
          key={tag.id}
          type="button"
          disabled={disabled}
          onClick={() => onToggle(tag.id)}
          title={`Odebrat štítek ${tag.label}`}
          aria-label={`Odebrat štítek ${tag.label}`}
          className={cn(
            "group relative inline-flex max-w-full p-0.5",
            "transition-[opacity,filter] hover:opacity-80",
            // Fokus ve tvaru visačky, ne obdélníku tlačítka.
            TAG_FOCUS_CLASS,
            "disabled:cursor-not-allowed disabled:opacity-60",
          )}
        >
          <TagBadge label={tag.label} color={tag.color} size="xs" />

          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-surface-active text-foreground-muted shadow-raised transition-colors group-hover:bg-danger-subtle group-hover:text-danger"
          >
            <X size={10} />
          </span>
        </button>
      ))}

      {/* Nabídka zůstává otevřená, aby šlo vybrat víc štítků najednou. */}
      <InlinePicker
        label="Štítky řádku"
        renderTrigger={(triggerProps) => (
          <button
            {...triggerProps}
            type="button"
            disabled={disabled}
            title="Přidat nebo odebrat štítky"
            aria-label="Přidat nebo odebrat štítky"
            className={cn(
              TEXT.caption,
              "inline-flex h-8 font-bold items-center gap-1 rounded-full bg-surface-subtle px-3 transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60",
              FOCUS_RING.button,
            )}
          >
            <Plus size={12} aria-hidden="true" className="shrink-0" />
            Štítek
          </button>
        )}
      >
        {(close) => (
          <div>
            <TagOptionList
              compact
              tags={tags.map((tag) => ({ ...tag, archived: false }))}
              selectedIds={selectedTagIds}
              onToggle={onToggle}
            />

            {/* Zůstává u spodního okraje i při dlouhém seznamu. */}
            <div className="sticky -bottom-2 -mx-2 -mb-2 bg-surface p-2">
              <button
                type="button"
                onClick={close}
                className={cn(
                  TEXT.strong,
                  "w-full rounded-full bg-primary px-4 py-2 text-primary-foreground transition-colors hover:bg-primary-hover",
                  FOCUS_RING.button,
                )}
              >
                Hotovo
              </button>
            </div>
          </div>
        )}
      </InlinePicker>
    </div>
  );
}
