//src/features/tags/components/CompactTagPicker.tsx
import { Plus, X } from "lucide-react";
import type { ImportReviewTagOption } from "../../transactions/import/types";

import TagBadge from "@/features/tags/components/TagBadge";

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

  const unselectedTags = tags.filter((tag) => !selectedTagIds.includes(tag.id));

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
          className="
      group relative
      inline-flex max-w-full
      rounded-xl
      p-0.5
      transition-[opacity,transform,box-shadow]
      hover:scale-[1.02]
      focus-visible:outline-none
      focus-visible:ring-2
      focus-visible:ring-focus-ring
      disabled:cursor-not-allowed
      disabled:opacity-60
    "
        >
          <TagBadge label={tag.label} color={tag.color} />

          <span
            aria-hidden
            className="
        absolute -right-1 -top-1
        flex size-4
        items-center justify-center
        rounded-full
        bg-surface-active
        text-foreground-muted
        shadow-sm
        transition-colors
        group-hover:bg-danger-subtle
        group-hover:text-danger
      "
          >
            <X size={10} />
          </span>
        </button>
      ))}

      {unselectedTags.length > 0 && (
        <label
          className="
            relative
            inline-flex h-6 items-center
            rounded-3xl
            bg-surface-hover
            px-2
            text-[11px] font-bold
            text-foreground-muted
            transition-colors
            hover:text-foreground
          "
        >
          <Plus size={10} className="mr-1 shrink-0" />

          <select
            value=""
            disabled={disabled}
            onChange={(event) => {
              const tagId = event.target.value;

              if (tagId) {
                onToggle(tagId);
              }
            }}
            className="
              w-14
              cursor-pointer
              appearance-none
              bg-transparent
              pr-4
              outline-none
              disabled:cursor-not-allowed
            "
          >
            <option value="">Přidat</option>

            {unselectedTags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.label}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
