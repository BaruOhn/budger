import { ITEM_STRETCHED_CLASS } from "@/components/ui/item-classes";
import Card from "@/components/ui/Card";
import { cn } from "@/lib/utils";

import type { Tag } from "../types";
import { describeTagUsage } from "../tag-usage";

import TagIcon from "./TagIcon";
import { TEXT } from "@/components/ui/typography";

/**
 * Karta štítku v mřížce – stejné chování jako řádek (rozhodnutí 27):
 * klik kamkoli otevře úpravu, u archivovaného nabídku obnovení.
 * Postavená stejně jako karta kategorie (ikona, název, využití).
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
      className="relative flex min-h-36 flex-col justify-between overflow-hidden"
    >
      <TagIcon
        color={tag.color}
        size={42}
        className={tag.archived ? "opacity-60" : undefined}
      />

      <div className="mt-5">
        {/* Tlačítko roztažené přes celou kartu. */}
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
            "wrap-break-word text-left",
            tag.archived ? "text-foreground-muted" : "text-foreground",
          )}
        >
          {tag.name}
        </button>

        {/* Kolik transakcí ho používá (N1), stejně jako v řádku. */}
        <p className={cn(TEXT.caption, "mt-1")}>
          {describeTagUsage(tag.usage)}
        </p>
      </div>
    </Card>
  );
}
