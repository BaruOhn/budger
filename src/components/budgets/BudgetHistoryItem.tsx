import ProgressBar from "@/components/shared/ProgressBar";
import { formatCurrency } from "@/lib/currency";
import { calculatePercentage } from "@/lib/percentage";
import { BudgetHistoryItem as Item } from "@/types/budgetDetail";

export default function BudgetHistoryItem({
  item,
}: {
  item: Item;
}) {
  const percent = calculatePercentage(item.spent, item.total);
  const isOver = percent > 100;

  return (
    <div className="rounded-2xl border border-secondary bg-surface p-4">
      <p className="font-black text-foreground">{item.label}</p>

      <p className="mt-1 text-sm font-bold text-foreground/70">
        Utraceno {formatCurrency(item.spent)} / {formatCurrency(item.total)} ({percent}%)
      </p>

      <ProgressBar
        value={Math.min(percent, 100)}
        tone={isOver ? "danger" : "success"}
        className="mt-3"
      />
    </div>
  );
}