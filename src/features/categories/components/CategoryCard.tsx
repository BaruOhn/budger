import { ITEM_STRETCHED_CLASS } from "@/components/ui/itemClasses";
import Card from "@/components/ui/Card";
import { cn } from "@/lib/utils";

import { describeCategoryUsage } from "../categoryUsage";
import type { Category } from "../types";

import CategoryIcon from "./CategoryIcon";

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
      className={cn(
        "relative flex min-h-36 flex-col justify-between overflow-hidden",
        // Archivovaná kategorie na tlumeném podkladu.
        archived && "bg-surface-subtle",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <CategoryIcon
          icon={category.icon}
          color={category.color}
          size={42}
          className={archived ? "opacity-60" : undefined}
        />

        {archived && (
          <span className="inline-flex rounded-full bg-surface-active px-2 py-1 text-[9px] font-black uppercase tracking-wider text-foreground-muted">
            Archivováno
          </span>
        )}
      </div>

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
            "wrap-break-word text-left text-base font-bold",
            archived ? "text-foreground-muted" : "text-foreground",
          )}
        >
          {category.name}
        </button>

        {/* Kolik ji toho používá (N1). */}
        <p className="mt-1 text-xs font-semibold text-foreground-muted">
          {describeCategoryUsage(category.usage)}
        </p>
      </div>
    </Card>
  );
}
