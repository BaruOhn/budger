import type { ReactNode } from "react";

import Card from "@/components/ui/Card";
import {
  ITEM_STRETCHED_CLASS,
  LIST_FRAME_CLASS,
} from "@/components/ui/item-classes";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";
import type { ViewMode } from "@/lib/view-mode";

interface ArchivableItem {
  id: string;
  name: string;
  archived: boolean;
}

interface ItemProps<T extends ArchivableItem> {
  // Aktivní položka otevře úpravu, archivovaná nabídku obnovení.
  onOpen: (item: T) => void;

  // Ve 4. pádě pro popisek tlačítka („Upravit kategorii Jídlo“).
  objectName: string;

  renderIcon: (
    item: T,
    props: { size: number; className?: string },
  ) => ReactNode;

  // Popis použití pod názvem („3 transakce“).
  describe: (item: T) => string;
}

/**
 * Vykreslí kategorie nebo štítky v Nastavení jako seznam, nebo mřížku
 * karet.
 *
 * Klik kamkoli na položku ji otevře. Archivace a smazání jsou až v okně
 * úpravy, aby se nedaly spustit omylem při procházení seznamu.
 */
export default function ArchivableItemList<T extends ArchivableItem>({
  items,
  viewMode,
  ...itemProps
}: ItemProps<T> & { items: readonly T[]; viewMode: ViewMode }) {
  if (viewMode === "list") {
    return (
      <div className={LIST_FRAME_CLASS}>
        {items.map((item) => (
          <ItemRow key={item.id} item={item} {...itemProps} />
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn(
        // Sloupců je, kolik se jich vejde podle místa pro obsah, ne podle šířky okna.
        "grid grid-cols-[repeat(auto-fill,minmax(min(10rem,100%),1fr))] gap-3",
        PAGE_GUTTER_RIGHT,
      )}
    >
      {items.map((item) => (
        <ItemCard key={item.id} item={item} {...itemProps} />
      ))}
    </div>
  );
}

function ItemRow<T extends ArchivableItem>({
  item,
  onOpen,
  objectName,
  renderIcon,
  describe,
}: ItemProps<T> & { item: T }) {
  return (
    <div className="relative flex items-center gap-4 px-4 py-4 transition-colors hover:bg-surface-hover md:px-6">
      {renderIcon(item, { size: 38, className: iconClassName(item) })}

      <div className="min-w-0">
        <ItemButton
          item={item}
          onOpen={onOpen}
          objectName={objectName}
          className="block max-w-full"
        />

        <p
          className={cn(
            TEXT.text,
            "mt-0.5 wrap-break-word text-foreground-muted",
          )}
        >
          {describe(item)}
        </p>
      </div>
    </div>
  );
}

function ItemCard<T extends ArchivableItem>({
  item,
  onOpen,
  objectName,
  renderIcon,
  describe,
}: ItemProps<T> & { item: T }) {
  return (
    <Card
      as="article"
      interactive
      padding="compact"
      className="relative flex min-h-36 flex-col justify-between overflow-hidden"
    >
      {renderIcon(item, { size: 42, className: iconClassName(item) })}

      <div className="mt-5">
        <ItemButton item={item} onOpen={onOpen} objectName={objectName} />

        <p className={cn(TEXT.caption, "mt-1")}>{describe(item)}</p>
      </div>
    </Card>
  );
}

// Název položky jako tlačítko roztažené přes celý řádek nebo kartu.
function ItemButton<T extends ArchivableItem>({
  item,
  onOpen,
  objectName,
  className,
}: Pick<ItemProps<T>, "onOpen" | "objectName"> & {
  item: T;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      aria-label={`${item.archived ? "Obnovit" : "Upravit"} ${objectName} ${item.name}`}
      className={cn(
        ITEM_STRETCHED_CLASS,
        TEXT.item,
        "wrap-break-word text-left",
        item.archived ? "text-foreground-muted" : "text-foreground",
        className,
      )}
    >
      {item.name}
    </button>
  );
}

function iconClassName(item: ArchivableItem): string | undefined {
  return item.archived ? "opacity-60" : undefined;
}
