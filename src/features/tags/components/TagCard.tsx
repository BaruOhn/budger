import { ITEM_STRETCHED_CLASS } from "@/components/ui/itemClasses";
import Card from "@/components/ui/Card";

import type { Tag } from "../types";
import { describeTagUsage } from "../tagUsage";

import TagBadge from "./TagBadge";

/**
 * Karta štítku v mřížce – stejné chování jako řádek (rozhodnutí 27):
 * klik kamkoli otevře úpravu, u archivovaného nabídku obnovení.
 */
export default function TagCard({
  tag,
  onOpen,
}: {
  tag: Tag;
  onOpen: (tag: Tag) => void;
}) {
  return (
    <Card
      as="article"
      interactive
      padding="compact"
      className="group relative flex min-h-36 flex-col justify-between overflow-hidden"
    >
      {/* Tlačítko roztažené přes celou kartu; jméno čte čtečka z popisku. */}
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
      </button>

      <div className="mt-5">
        {/* Kolik transakcí ho používá (N1), stejně jako v řádku. */}
        <p className="text-xs font-semibold text-foreground-muted">
          {describeTagUsage(tag.usage)}
        </p>

        {tag.archived && (
          <span className="mt-2 inline-flex rounded-full bg-surface-active px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-foreground-muted">
            Archivováno
          </span>
        )}
      </div>
    </Card>
  );
}
