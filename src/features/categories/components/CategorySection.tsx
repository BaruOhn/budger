import type { ReactNode } from "react";

import type { ViewMode } from "@/components/ui/ViewModeToggle";

import type { Category } from "../types";

import CategoryCard from "./CategoryCard";
import CategoryRow from "./CategoryRow";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import EmptyState from "@/components/ui/EmptyState";
import SectionHeading from "@/components/ui/SectionHeading";
import { cn } from "@/lib/utils";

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

  // Klik na kategorii (rozhodnutí 27): úprava, nebo obnovení archivované.
  onOpen: (category: Category) => void;

  headerAction?: ReactNode;
}) {
  return (
    <section>
      {/*
       * Nadpis sekce jako na ostatních stránkách (rozhodnutí 19: malé
       * verzálky jen u štítků karet); přepínač zobrazení zarovnaný
       * s tlačítky hlavičky.
       */}
      <SectionHeading
        title={label}
        action={headerAction}
        className={cn("mb-0 min-h-15 py-4", PAGE_GUTTER_RIGHT)}
      />

      {categories.length === 0 ? (
        <EmptyState variant="card" description={emptyMessage} />
      ) : viewMode === "list" ? (
        <div className="overflow-hidden rounded-l-3xl @[90rem]/main:rounded-r-3xl bg-surface">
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
            "grid grid-cols-[repeat(auto-fill,minmax(min(10rem,100%),1fr))] gap-3",
            // Mřížka karet má okraj vpravo jako dlaždice Přehledu. Sloupců je,
            // kolik se jich vejde při minimální šířce dlaždice (FE-1) – podle
            // místa pro obsah, ne podle šířky okna.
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
