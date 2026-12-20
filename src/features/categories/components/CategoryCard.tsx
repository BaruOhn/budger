import { ITEM_STRETCHED_CLASS } from "@/components/ui/item-classes";
import Card from "@/components/ui/Card";
import { cn } from "@/lib/utils";

import { describeCategoryUsage } from "../category-usage";
import type { Category } from "../types";

import CategoryIcon from "./CategoryIcon";
import { TEXT } from "@/components/ui/typography";

/**
 * Karta kategorie v mřížce – stejné chování jako řádek (rozhodnutí 27):
 * klik kamkoli otevře úpravu, u archivované nabídku obnovení.
 */
export default function CategoryCard({
  category,
  onOpen,
}: {
  category: Category;
  onOpen: (category: Category) => void;
}) {
  const { archived } = category;

  return (
    <Card
      as="article"
      interactive
      padding="compact"
      className="relative flex min-h-36 flex-col justify-between overflow-hidden"
    >
      <CategoryIcon
        icon={category.icon}
        color={category.color}
        size={42}
        className={archived ? "opacity-60" : undefined}
      />

      <div className="mt-5">
        {/* Tlačítko roztažené přes celou kartu. */}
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
            "wrap-break-word text-left",
            archived ? "text-foreground-muted" : "text-foreground",
          )}
        >
          {category.name}
        </button>

        {/* Kolik ji toho používá (N1). */}
        <p className={cn(TEXT.caption, "mt-1")}>
          {describeCategoryUsage(category.usage)}
        </p>
      </div>
    </Card>
  );
}
