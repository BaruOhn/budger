import type { ReactNode } from "react";

import EmptyState from "@/components/ui/EmptyState";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import SectionHeading from "@/components/ui/SectionHeading";
import { cn } from "@/lib/utils";
import type { ViewMode } from "@/lib/view-mode";

import type { Category } from "../types";
import CategoryCard from "./CategoryCard";
import CategoryRow from "./CategoryRow";

/**
 * Vykreslí oddíl kategorií jako seznam, nebo mřížku karet.
 */
export default function CategorySection({
  label,
  emptyMessage,
  categories,
  viewMode,
  onOpen,
  headerAction,
}: {
  label: string;
  emptyMessage: string;
  categories: Category[];
  viewMode: ViewMode;
  // Aktivní kategorie otevře úpravu, archivovaná nabídku obnovení.
  onOpen: (category: Category) => void;
  headerAction?: ReactNode;
}) {
  return (
    <section>
      <SectionHeading
        title={label}
        action={headerAction}
        className={cn("mb-0 min-h-15 py-4", PAGE_GUTTER_RIGHT)}
      />

      {categories.length === 0 ? (
        <EmptyState variant="card" description={emptyMessage} />
      ) : viewMode === "list" ? (
        <div className="overflow-hidden rounded-bleed bg-surface">
          <div className="divide-y divide-border">
            {categories.map((category) => (
              <CategoryRow
                key={category.id}
                category={category}
                onOpen={onOpen}
              />
            ))}
          </div>
        </div>
      ) : (
        <div
          className={cn(
            // Sloupců je, kolik se jich vejde podle místa pro obsah, ne podle šířky okna.
            "grid grid-cols-[repeat(auto-fill,minmax(min(10rem,100%),1fr))] gap-3",
            PAGE_GUTTER_RIGHT,
          )}
        >
          {categories.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              onOpen={onOpen}
            />
          ))}
        </div>
      )}
    </section>
  );
}
