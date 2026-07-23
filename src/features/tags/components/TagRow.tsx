import { Edit2, RotateCcw, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";

import type { Tag } from "../types";
import TagBadge from "./TagBadge";

export default function TagRow({
  tag,
  pending,
  onEdit,
  onDelete,
  onRestore,
}: {
  tag: Tag;
  pending: boolean;

  onEdit?: (tag: Tag) => void;

  onDelete?: (tag: Tag) => void;

  onRestore?: (tag: Tag) => void;
}) {
  return (
    <div
      className="
        group relative
        flex items-center justify-between
        gap-4
        px-4 py-4
        transition-colors
        hover:bg-surface-hover
        md:px-6
      "
    >
      <div
        className={cn(
          "flex min-w-0 flex-1",
          "items-center gap-4",
          "transition-[padding]",
          "md:group-hover:pr-24",
          "md:group-focus-within:pr-24",
        )}
      >
        <div className="min-w-0 flex-1">
          <TagBadge
            label={tag.name}
            color={tag.color}
            archived={tag.archived}
            holeClassName="
        bg-surface
        group-hover:bg-surface-hover
      "
          />

          {tag.archived && (
            <span
              className="
          ml-2 inline-flex
          rounded-full
          bg-surface-active
          px-2 py-0.5
          text-[10px] font-black
          uppercase tracking-wider
          text-foreground-muted
        "
            >
              Archivováno
            </span>
          )}
        </div>

        <div className="min-w-0">
          <span className="block truncate text-base font-bold text-foreground">
            {tag.name}
          </span>

          {tag.archived && (
            <span
              className="
                mt-1 inline-flex
                rounded-full
                bg-surface-active
                px-2 py-0.5
                text-[10px] font-black
                uppercase tracking-wider
                text-foreground-muted
              "
            >
              Archivováno
            </span>
          )}
        </div>
      </div>

      <div
        className={cn(
          "flex shrink-0 items-center gap-1",
          "rounded-3xl bg-surface p-1",

          "md:absolute md:right-4",
          "md:top-1/2",
          "md:-translate-y-1/2",

          "md:opacity-0",
          "md:transition-opacity",
          "md:group-hover:opacity-100",
          "md:group-focus-within:opacity-100",
        )}
        aria-busy={pending}
      >
        {tag.archived ? (
          <button
            type="button"
            onClick={() => onRestore?.(tag)}
            disabled={pending}
            className="
              flex size-9
              items-center justify-center
              rounded-3xl
              text-foreground-muted
              transition-colors
              hover:bg-success-subtle
              hover:text-success
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-focus-ring
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
            aria-label={`Obnovit štítek ${tag.name}`}
            title="Obnovit"
          >
            <RotateCcw size={16} aria-hidden />
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onEdit?.(tag)}
              disabled={pending}
              className="
                flex size-9
                items-center justify-center
                rounded-3xl
                text-foreground-muted
                transition-colors
                hover:bg-primary-subtle
                hover:text-primary
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-focus-ring
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
              aria-label={`Upravit štítek ${tag.name}`}
              title="Upravit"
            >
              <Edit2 size={16} aria-hidden />
            </button>

            <button
              type="button"
              onClick={() => onDelete?.(tag)}
              disabled={pending}
              className="
                flex size-9
                items-center justify-center
                rounded-3xl
                text-foreground-muted
                transition-colors
                hover:bg-danger-subtle
                hover:text-danger
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-danger/40
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
              aria-label={`Odstranit štítek ${tag.name}`}
              title={tag.usage.total > 0 ? "Archivovat" : "Smazat"}
            >
              <Trash2 size={16} aria-hidden />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
