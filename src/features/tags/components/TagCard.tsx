import {
  MoreVertical,
  Tag as TagIcon,
} from "lucide-react";

import { Tag } from "../types";

export default function TagCard({
  tag,
  onEdit,
}: {
  tag: Tag;
  onEdit: (tag: Tag) => void;
}) {
  return (
    <article
      className="
        group
        flex min-h-36
        flex-col justify-between
        rounded-3xl
        bg-surface
        p-4
        transition-colors
        hover:bg-surface-hover
      "
    >
      <div className="flex items-start justify-between gap-3">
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

        <button
          type="button"
          onClick={() => onEdit(tag)}
          className="
            flex size-9 shrink-0
            items-center justify-center
            rounded-2xl
            text-foreground-muted
            transition-colors
            hover:bg-primary-subtle
            hover:text-primary
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-primary/40
          "
          aria-label={`Upravit štítek ${tag.name}`}
        >
          <MoreVertical size={18} />
        </button>
      </div>

      <p
        className="
          mt-5
          wrap-break-word
          text-base font-bold
          text-foreground
        "
      >
        {tag.name}
      </p>
    </article>
  );
}