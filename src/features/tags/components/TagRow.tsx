import {
  MoreVertical,
  Tag as TagIcon,
} from "lucide-react";

import { Tag } from "../types";

export default function TagRow({
  tag,
  onEdit,
}: {
  tag: Tag;
  onEdit: (tag: Tag) => void;
}) {
  return (
    <div
      className="
        group
        flex items-center justify-between
        gap-4
        px-4 py-4
        transition-colors
        hover:bg-surface-hover
        md:px-6
      "
    >
      <div className="flex min-w-0 items-center gap-4">
        <div
          className="
            relative
            flex size-11 shrink-0
            items-center justify-center
            rounded-3xl
            bg-surface-subtle
          "
        >
          <TagIcon
            size={20}
            style={{
              color: tag.color,
            }}
          />

          <span
            className="
              absolute -bottom-1 -right-1
              size-3.5
              rounded-full
              border-2 border-surface
            "
            style={{
              backgroundColor:
                tag.color,
            }}
          />
        </div>

        <span className="truncate text-base font-bold text-foreground">
          {tag.name}
        </span>
      </div>

      <button
        type="button"
        onClick={() =>
          onEdit(tag)
        }
        className="
          flex size-10 shrink-0
          items-center justify-center
          rounded-3xl
          text-foreground-muted
          transition-colors
          hover:bg-primary-subtle
          hover:text-primary
        "
        aria-label={`Upravit štítek ${tag.name}`}
      >
        <MoreVertical size={18} />
      </button>
    </div>
  );
}