import {
  Plus,
  X,
} from "lucide-react";
import type { ImportReviewTagOption } from "../types";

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

  const selectedTags = tags.filter((tag) =>
    selectedTagIds.includes(tag.id),
  );

  const unselectedTags = tags.filter(
    (tag) => !selectedTagIds.includes(tag.id),
  );

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      {selectedTags.map((tag) => (
        <button
          key={tag.id}
          type="button"
          disabled={disabled}
          onClick={() => onToggle(tag.id)}
          title="Odebrat štítek"
          className="
            group
            flex h-6 items-center gap-1
            rounded-3xl
            bg-accent-subtle
            pl-2 pr-1.5
            text-[11px] font-bold
            text-foreground
            transition-colors
            hover:text-accent
            disabled:cursor-not-allowed
            disabled:opacity-60
          "
        >
          {tag.label}

          <X
            size={10}
            className="
              opacity-50
              group-hover:opacity-100
            "
          />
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
          <Plus
            size={10}
            className="mr-1 shrink-0"
          />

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
              w-12.5
              cursor-pointer
              appearance-none
              bg-transparent
              pr-4
              outline-none
              disabled:cursor-not-allowed
            "
          >
            <option value="">
              Štítek
            </option>

            {unselectedTags.map((tag) => (
              <option
                key={tag.id}
                value={tag.id}
              >
                {tag.label}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}