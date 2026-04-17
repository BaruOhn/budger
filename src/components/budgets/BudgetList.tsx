import BudgetListItem from "@/components/budgets/BudgetListItem";
import { BudgetItem } from "@/types/budgets";

export default function BudgetList({
  budgets,
}: {
  budgets: BudgetItem[];
}) {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-4 pl-4">
      {budgets.map((budget) => (
        <BudgetListItem key={budget.id} budget={budget} />
      ))}
    </section>
  );
}