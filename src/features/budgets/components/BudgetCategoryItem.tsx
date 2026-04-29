import TransactionIcon from "@/features/transactions/components/TransactionIcon";
import ProgressBar from "@/components/ui/ProgressBar";
import { formatCurrency, calculatePercentage } from "@/shared/lib/formatters";
import { BudgetCategoryDetail } from "../types";

export default function BudgetCategoryItem({ category }: { category: BudgetCategoryDetail }) {
  const percent = calculatePercentage(category.spent, category.total);
  const remaining = category.total - category.spent;

  const tone = {
    danger: "danger",
    safe: "success",
    neutral: "default"
  }[category.status] as any;

  return (
    <div className="grid grid-cols-[auto_1fr_auto] items-center gap-4 py-4">
      <TransactionIcon icon={category.icon} type="expense" />

      <div className="min-w-0">
        <p className="font-extrabold text-foreground truncate">{category.name}</p>
        <ProgressBar value={percent} tone={tone} className="mt-2" />
      </div>

      <div className="text-right shrink-0">
        <p className="font-black text-foreground">
          {formatCurrency(category.spent)}
        </p>
        <p className="text-xs font-bold text-foreground-muted uppercase">
          zbývá {formatCurrency(remaining)}
        </p>
      </div>
    </div>
  );
}