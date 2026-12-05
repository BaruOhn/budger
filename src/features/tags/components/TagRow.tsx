import { ITEM_STRETCHED_CLASS } from "@/components/ui/itemClasses";

import type { Tag } from "../types";
import { describeTagUsage } from "../tagUsage";

import TagBadge from "./TagBadge";

/**
 * Řádek štítku (rozhodnutí 27): klik kamkoli otevře štítek – aktivní
 * okno úpravy (Archivovat / Smazat jsou v něm), archivovaný nabídku
 * obnovení. Řádek nemá vlastní ikony akcí.
 */
export default function TagRow({
  tag,
  onOpen,
}: {
  tag: Tag;
  onOpen: (tag: Tag) => void;
}) {
  return (
    <div className="group relative px-4 py-4 transition-colors hover:bg-surface-hover md:px-6">
      {/* Tlačítko roztažené přes celý řádek; jméno čte čtečka z popisku. */}
      <button
        type="button"
        onClick={() => onOpen(tag)}
        aria-label={
          tag.archived
            ? `Obnovit štítek ${tag.name}`
            : `Upravit štítek ${tag.name}`
        }
        className={`block max-w-full text-left ${ITEM_STRETCHED_CLASS}`}
      >
        <TagBadge
          label={tag.name}
          color={tag.color}
          archived={tag.archived}
          holeClassName="bg-surface group-hover:bg-surface-hover"
        />

        {tag.archived && (
          <span className="ml-2 inline-flex rounded-full bg-surface-active px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-foreground-muted">
            Archivováno
          </span>
        )}
      </button>

      {/* Kolik transakcí ho používá (N1). */}
      <p className="mt-1 truncate text-sm font-semibold text-foreground-muted">
        {describeTagUsage(tag.usage)}
      </p>
    </div>
  );
}
