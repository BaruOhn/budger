import BudgetUsageChart from "./BudgetUsageChart";
import { formatCurrency, calculatePercentage } from "@/lib/formatters";

export default function BudgetSummaryChart({
  total,
  spent,
}: {
  total: number;
  spent: number;
}) {
  const safeTotal = Math.max(total, 0);
  const safeSpent = Math.max(spent, 0);
  const percent = calculatePercentage(safeSpent, safeTotal);
  const isOverBudget = safeTotal > 0 && safeSpent > safeTotal;

  return (
    <div className="flex flex-col items-center gap-8 py-6 md:py-10">
      <BudgetUsageChart total={safeTotal} spent={safeSpent} />

      <div className="space-y-1 text-center">
        <p className="text-2xl font-black text-foreground md:text-3xl">
          {formatCurrency(safeSpent)}{" "}
          <span className="text-lg font-bold text-foreground-muted">
            / {formatCurrency(safeTotal)}
          </span>
        </p>

        <p
          className={
            isOverBudget
              ? "text-sm font-bold uppercase tracking-widest text-error"
              : "text-sm font-bold uppercase tracking-widest text-foreground-muted"
          }
        >
          {percent} % využito {isOverBudget ? "– limit překročen" : "z limitu"}
        </p>
      </div>
    </div>
  );
}