import BudgetCategoryItem from "./BudgetCategoryItem";
import { BudgetCategoryDetail } from "../types";
import SectionHeading from "@/components/ui/SectionHeading";

export default function BudgetCategoryList({
  categories,
}: {
  categories: BudgetCategoryDetail[];
}) {
  return (
    <section className="space-y-4">
      <SectionHeading title="Podle kategorií" />

      <div className="flex flex-col divide-y divide-border/40 bg-surface/30 rounded-2xl px-4 md:px-6">
        {categories.map((cat) => (
          <BudgetCategoryItem key={cat.id} category={cat} />
        ))}
      </div>
    </section>
  );
}