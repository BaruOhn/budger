import type { ReactNode } from "react";

import ArchivableItemList from "@/components/ui/ArchivableItemList";
import EmptyState from "@/components/ui/EmptyState";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import SectionHeading from "@/components/ui/SectionHeading";
import type { ViewMode } from "@/lib/view-mode";

import { describeCategoryUsage } from "../category-usage";
import type { Category } from "../types";
import CategoryIcon from "./CategoryIcon";

/**
 * Vykreslí oddíl kategorií s nadpisem, prázdný s textem místo seznamu.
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
        className={PAGE_GUTTER_RIGHT}
      />

      {categories.length === 0 ? (
        <EmptyState variant="card" description={emptyMessage} />
      ) : (
        <ArchivableItemList
          items={categories}
          viewMode={viewMode}
          onOpen={onOpen}
          objectName="kategorii"
          renderIcon={(category, props) => (
            <CategoryIcon
              icon={category.icon}
              color={category.color}
              {...props}
            />
          )}
          describe={(category) => describeCategoryUsage(category.usage)}
        />
      )}
    </section>
  );
}
