"use client";

import { Plus, X } from "lucide-react";
import type { ImportReviewTagOption } from "../../transactions/import/types";

import InlinePicker from "@/components/ui/InlinePicker";
import TagBadge, { TAG_FOCUS_CLASS } from "@/features/tags/components/TagBadge";

import { cn } from "@/lib/utils";

import TagOptionList from "./TagOptionList";
import { TEXT } from "@/components/ui/typography";

interface CompactTagPickerProps {
  selectedTagIds: string[];
  tags: ImportReviewTagOption[];
  disabled: boolean;
  onToggle: (tagId: string) => void;
}

export function CompactTagPicker({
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
            aria-hidden
            className="
        absolute -right-1 -top-1
        flex size-4
        items-center justify-center
        rounded-full
        bg-surface-active
        text-foreground-muted
        shadow-raised
        transition-colors
        group-hover:bg-danger-subtle
        group-hover:text-danger
      "
          >
            <X size={10} />
          </span>
        </button>
      ))}

      {/*
       * Přidání štítku: nabídka se stejným výběrem jako v okně transakce
       * (MOD1c2), zůstává otevřená pro více štítků.
       */}
      <InlinePicker
        label="Štítky řádku"
        renderTrigger={(triggerProps) => (
          <button
            {...triggerProps}
            type="button"
            disabled={disabled}
            title="Přidat nebo odebrat štítky"
            aria-label="Přidat nebo odebrat štítky"
            /*
             * Štítky patří k hlavním úkolům importu (FE-27), proto je
             * tlačítko šedý čip – je vidět, že na něj jde klepnout.
             * Stejný text i se štítky: přidává se další, odebírá se
             * křížkem na štítku nebo v nabídce.
             */
            className={cn(
              TEXT.caption,
              "font-bold inline-flex h-8 items-center gap-1 rounded-full bg-surface-subtle px-3 transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-60",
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
