import { ViewMode } from "@/components/ui/ViewModeToggle";
import { Category } from "../types";
import CategoryCard from "./CategoryCard";
import { ReactNode } from "react";
import CategoryRow from "./CategoryRow";

export default function CategorySection({
  label,
  emptyMessage,
  categories,
  viewMode,
  onEdit,
  headerAction,
}: {
  label: string;
  emptyMessage: string;
  categories: Category[];
  viewMode: ViewMode;
  onEdit: (category: Category) => void;
  headerAction?: ReactNode;
}) {
  return (
    <section>
      <div
        className="
          flex min-h-15
          items-center justify-between
          gap-4
          px-4 py-4
        "
      >
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted">
          {label}
        </p>

        {headerAction}
      </div>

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
            {categories.map(
              (category) => (
                <CategoryRow
                  key={category.id}
                  category={category}
                  onEdit={onEdit}
                />
              ),
            )}
          </div>
        </div>
      ) : (
        <div
          className="
            grid
            grid-cols-2
            gap-3
            px-4
            md:grid-cols-3
            md:px-6
            xl:grid-cols-4
          "
        >
          {categories.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              onEdit={onEdit}
            />
          ))}
        </div>
      )}
    </section>
  );
}