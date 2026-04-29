import SummaryDonutChart from "@/components/ui/SummaryDonutChart";
import { formatCurrency, calculatePercentage } from "@/shared/lib/formatters";

export default function BudgetSummaryChart({
  total,
  spent,
}: {
  total: number;
  spent: number;
}) {
  const safeSpent = Math.max(spent, 0);
  const safeRemaining = Math.max(total - spent, 0);
  const percent = calculatePercentage(safeSpent, total);

  return (
    <div className="flex flex-col items-center gap-8 py-6 md:py-10">
      <SummaryDonutChart
        ariaLabel="Přehled čerpání rozpočtu"
        segments={[
          { value: safeSpent, color: "var(--color-secondary)" },
          { value: safeRemaining, color: "var(--color-background)" },
        ]}
        sizeClassName="h-64 w-64 md:h-72 md:w-72"
        innerSizeClassName="h-40 w-40 md:h-48 md:w-48"
      />

      <div className="text-center space-y-1">
        <p className="text-2xl font-black text-foreground md:text-3xl">
          {formatCurrency(spent)} <span className="text-foreground-muted font-bold text-lg">/ {formatCurrency(total)}</span>
        </p>
        <p className="text-sm font-bold uppercase tracking-widest text-foreground-muted">
          {percent} % využito z limitu
        </p>
      </div>
    </div>
  );
}