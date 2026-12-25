import { ITEM_STRETCHED_CLASS } from "@/components/ui/item-classes";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import { describeTagUsage } from "../tag-usage";
import type { Tag } from "../types";
import TagIcon from "./TagIcon";

/**
 * Vykreslí řádek štítku; chová se stejně jako `CategoryRow`.
 */
export default function TagRow({
  tag,
  onOpen,
}: {
  tag: Tag;
  onOpen: (tag: Tag) => void;
}) {
  return (
    <div className="relative flex items-center gap-4 px-4 py-4 transition-colors hover:bg-surface-hover md:px-6">
      <TagIcon
        color={tag.color}
        size={38}
        className={tag.archived ? "opacity-60" : undefined}
      />

      <div className="min-w-0">
        <button
          type="button"
          onClick={() => onOpen(tag)}
          aria-label={
            tag.archived
              ? `Obnovit štítek ${tag.name}`
              : `Upravit štítek ${tag.name}`
          }
          className={cn(
            ITEM_STRETCHED_CLASS,
            TEXT.item,
            "block max-w-full wrap-break-word text-left",
            tag.archived ? "text-foreground-muted" : "text-foreground",
          )}
        >
          {tag.name}
        </button>

        <p
          className={cn(
            TEXT.text,
            "mt-0.5 wrap-break-word text-foreground-muted",
          )}
        >
          {describeTagUsage(tag.usage)}
        </p>
      </div>
    </div>
  );
}
