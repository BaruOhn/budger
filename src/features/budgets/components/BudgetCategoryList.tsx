import SectionHeading from "@/components/ui/SectionHeading";

import type { BudgetCategoryDetail } from "../types";
import BudgetCategoryItem from "./BudgetCategoryItem";

/**
 * Vykreslí čerpání rozpočtu po kategoriích v detailu rozpočtu.
 */
export default function BudgetCategoryList({
  categories,
}: {
  categories: BudgetCategoryDetail[];
}) {
  return (
    <section className="space-y-4">
      <SectionHeading title="Podle kategorií" />

      <div className="flex flex-col divide-y divide-border rounded-bleed bg-surface px-4 md:px-6">
        {categories.map((category) => (
          <BudgetCategoryItem key={category.id} category={category} />
        ))}
      </div>
    </section>
  );
}
