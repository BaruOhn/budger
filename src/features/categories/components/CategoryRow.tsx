import { ITEM_STRETCHED_CLASS } from "@/components/ui/item-classes";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import { describeCategoryUsage } from "../category-usage";
import type { Category } from "../types";
import CategoryIcon from "./CategoryIcon";

/**
 * Vykreslí řádek kategorie; klik kamkoli otevře úpravu, u archivované
 * nabídku obnovení.
 *
 * Archivace a smazání jsou až v okně úpravy, aby se nedaly spustit
 * omylem při procházení seznamu.
 */
export default function CategoryRow({
  category,
  onOpen,
}: {
  category: Category;
  onOpen: (category: Category) => void;
}) {
  const { archived } = category;

  return (
    <div className="relative flex items-center gap-4 px-4 py-4 transition-colors hover:bg-surface-hover md:px-6">
      <CategoryIcon
        icon={category.icon}
        color={category.color}
        size={38}
        className={archived ? "opacity-60" : undefined}
      />

      <div className="min-w-0">
        <button
          type="button"
          onClick={() => onOpen(category)}
          aria-label={
            archived
              ? `Obnovit kategorii ${category.name}`
              : `Upravit kategorii ${category.name}`
          }
          className={cn(
            ITEM_STRETCHED_CLASS,
            TEXT.item,
            "block max-w-full wrap-break-word text-left",
            archived ? "text-foreground-muted" : "text-foreground",
          )}
        >
          {category.name}
        </button>

        <p
          className={cn(
            TEXT.text,
            "mt-0.5 wrap-break-word text-foreground-muted",
          )}
        >
          {describeCategoryUsage(category.usage)}
        </p>
      </div>
    </div>
  );
}
