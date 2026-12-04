import type { ReactNode } from "react";

import type { ViewMode } from "@/components/ui/ViewModeToggle";

import type { Category } from "../types";

import CategoryCard from "./CategoryCard";
import CategoryRow from "./CategoryRow";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import SectionHeading from "@/components/ui/SectionHeading";
import { cn } from "@/lib/utils";

export default function CategorySection({
  label,
  emptyMessage,
  categories,
  viewMode,
  onEdit,
  onDelete,
  onRestore,
  pendingDeleteId,
  pendingRestoreId,
  headerAction,
}: {
  label: string;
  emptyMessage: string;
  categories: Category[];
  viewMode: ViewMode;

  onEdit?: (category: Category) => void;

  onDelete?: (category: Category) => void;

  onRestore?: (category: Category) => void;

  pendingDeleteId?: string | null;

  pendingRestoreId?: string | null;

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
        <div className="overflow-hidden rounded-l-3xl bg-surface">
          <div className="m-4 rounded-3xl bg-surface-subtle px-6 py-8 text-center">
            <p className="text-sm font-medium text-foreground-muted">
              {emptyMessage}
            </p>
          </div>
        </div>
      ) : viewMode === "list" ? (
        <div className="overflow-hidden rounded-l-3xl bg-surface">
          <div className="divide-y divide-border">
            {categories.map((category) => (
              <CategoryRow
                key={category.id}
                category={category}
                onEdit={onEdit}
                onDelete={onDelete}
                onRestore={onRestore}
                isDeletePending={pendingDeleteId === category.id}
                isRestorePending={pendingRestoreId === category.id}
              />
            ))}
          </div>
        </div>
      ) : (
        <div
          className={cn(
            "grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4",
            // Mřížka karet má okraj vpravo jako dlaždice Přehledu.
            PAGE_GUTTER_RIGHT,
          )}
        >
          {categories.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              onEdit={onEdit}
              onDelete={onDelete}
              onRestore={onRestore}
              isDeletePending={pendingDeleteId === category.id}
              isRestorePending={pendingRestoreId === category.id}
            />
          ))}
        </div>
      )}
    </section>
  );
}
