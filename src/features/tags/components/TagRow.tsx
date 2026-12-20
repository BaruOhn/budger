import { ITEM_STRETCHED_CLASS } from "@/components/ui/item-classes";
import { cn } from "@/lib/utils";

import type { Tag } from "../types";
import { describeTagUsage } from "../tag-usage";

import TagIcon from "./TagIcon";
import { TEXT } from "@/components/ui/typography";

/**
 * Řádek štítku (rozhodnutí 27): klik kamkoli otevře štítek – aktivní
 * okno úpravy (Archivovat / Smazat jsou v něm), archivovaný nabídku
 * obnovení. Řádek nemá vlastní ikony akcí.
 *
 * Postavený stejně jako řádek kategorie (`CategoryRow`): ikona v barvě
 * štítku, tučně název a pod ním využití.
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
        {/* Tlačítko roztažené přes celý řádek. */}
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
            "block max-w-full break-words text-left",
            tag.archived ? "text-foreground-muted" : "text-foreground",
          )}
        >
          {tag.name}
        </button>

        {/* Kolik transakcí ho používá (N1). */}
        <p
          className={cn(TEXT.text, "mt-0.5 break-words text-foreground-muted")}
        >
          {describeTagUsage(tag.usage)}
        </p>
      </div>
    </div>
  );
}
