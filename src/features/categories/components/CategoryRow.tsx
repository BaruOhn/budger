import { ITEM_STRETCHED_CLASS } from "@/components/ui/itemClasses";
import { cn } from "@/lib/utils";

import { describeCategoryUsage } from "../categoryUsage";
import type { Category } from "../types";

import CategoryIcon from "./CategoryIcon";

/**
 * Řádek kategorie (rozhodnutí 27): klik kamkoli otevře kategorii –
 * aktivní okno úpravy (Archivovat / Smazat jsou v něm), archivovanou
 * nabídku obnovení. Řádek nemá vlastní ikony akcí.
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
    <div
      className={cn(
        "relative flex items-center gap-4 px-4 py-4 transition-colors md:px-6",
        archived
          ? "bg-surface-subtle hover:bg-surface-hover"
          : "hover:bg-surface-hover",
      )}
    >
      <CategoryIcon
        icon={category.icon}
        color={category.color}
        size={38}
        className={archived ? "opacity-60" : undefined}
      />

      <div className="min-w-0">
        {/* Tlačítko roztažené přes celý řádek. */}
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
            "block max-w-full truncate text-left text-base font-bold",
            archived ? "text-foreground-muted" : "text-foreground",
          )}
        >
          {category.name}
        </button>

        {archived && (
          <span className="mt-1 inline-flex rounded-full bg-surface-active px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-foreground-muted">
            Archivováno
          </span>
        )}

        {/* Kolik ji toho používá (N1). */}
        <p className="mt-0.5 truncate text-sm font-semibold text-foreground-muted">
          {describeCategoryUsage(category.usage)}
        </p>
      </div>
    </div>
  );
}
