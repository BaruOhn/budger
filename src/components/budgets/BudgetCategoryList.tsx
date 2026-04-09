import BudgetCategoryItem from "@/components/budgets/BudgetCategoryItem";
import { BudgetCategoryDetail } from "@/types/budgetDetail";

export default function BudgetCategoryList({
  categories,
}: {
  categories: BudgetCategoryDetail[];
}) {
  return (
    <section>
      <h3 className="mb-3 text-sm font-black text-foreground/70">
        Podle kategorií
      </h3>

      <div className="flex flex-col divide-y divide-secondary">
        {categories.map((cat) => (
          <BudgetCategoryItem key={cat.id} category={cat} />
        ))}
      </div>
    </section>
  );
}