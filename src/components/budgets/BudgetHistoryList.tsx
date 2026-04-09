import BudgetHistoryItem from "@/components/budgets/BudgetHistoryItem";
import { BudgetHistoryItem as Item } from "@/types/budgetDetail";

export default function BudgetHistoryList({
  history,
}: {
  history: Item[];
}) {
  return (
    <section>
      <h3 className="mb-3 text-sm font-black text-foreground/70">
        Předchozí období
      </h3>

      <div className="flex flex-col gap-4">
        {history.map((item) => (
          <BudgetHistoryItem key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}