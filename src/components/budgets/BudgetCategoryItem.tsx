import TransactionIcon from "@/components/transactions/TransactionIcon";
import ProgressBar from "@/components/shared/ProgressBar";
import { formatCurrency } from "@/lib/currency";
import { calculatePercentage } from "@/lib/percentage";
import { BudgetCategoryDetail } from "@/types/budgetDetail";

export default function BudgetCategoryItem({
  category,
}: {
  category: BudgetCategoryDetail;
}) {
  const percent = calculatePercentage(category.spent, category.total);
  const remaining = category.total - category.spent;

  const tone =
    category.status === "danger"
      ? "danger"
      : category.status === "safe"
      ? "success"
      : "default";

  return (
    <div className="grid grid-cols-[auto_1fr_auto] items-center gap-4 py-4">
      <TransactionIcon icon={category.icon} type="expense" />

      <div>
        <p className="font-extrabold text-foreground">{category.name}</p>
        <ProgressBar value={percent} tone={tone} className="mt-2" />
      </div>

      <div className="text-right">
        <p className="font-black text-foreground">
          {formatCurrency(category.spent)}
        </p>
        <p className="text-sm font-bold text-foreground/60">
          zbývá {formatCurrency(remaining)}
        </p>
      </div>
    </div>
  );
}