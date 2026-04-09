import SummaryDonutChart from "@/components/shared/SummaryDonutChart";
import { formatCurrency } from "@/lib/currency";

export default function BudgetSummaryChart({
  total,
  spent,
}: {
  total: number;
  spent: number;
}) {
  const safeSpent = Math.max(spent, 0);
  const safeRemaining = Math.max(total - spent, 0);
  const percent = total > 0 ? Math.min(Math.round((safeSpent / total) * 100), 100) : 0;

  return (
    <section className="px-5 py-5 md:px-7 md:py-7">
      <div className="flex flex-col items-center gap-6">
        <SummaryDonutChart
          ariaLabel="Přehled čerpání rozpočtu"
          segments={[
            { value: safeSpent, color: "var(--color-secondary)" },
            { value: safeRemaining, color: "var(--color-background)" },
          ]}
        />

        <div className="text-center">
          <p className="text-lg font-black text-foreground">
            {formatCurrency(spent)} / {formatCurrency(total)}
          </p>
          <p className="text-sm font-bold text-foreground/60">
            {percent} % využito
          </p>
        </div>
      </div>
    </section>
  );
}