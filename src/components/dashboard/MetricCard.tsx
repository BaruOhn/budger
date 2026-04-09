import Card from "@/components/shared/Card";
import { formatCurrency } from "@/lib/currency";
import { TrendingUp, TrendingDown } from "lucide-react";

export default function MetricCard({
  label,
  amount,
  tone = "default",
}: {
  label: string;
  amount: number;
  tone?: "income" | "expense" | "default";
}) {
  const isIncome = tone === "income";
  const isExpense = tone === "expense";

  return (
    <Card className="h-full p-6 bg-surface">
      <div className="flex h-full flex-col justify-between">
        <div className="flex items-center gap-3">
          <div
            className={
              isIncome
                ? "rounded-2xl bg-success/12 p-3 text-success"
                : isExpense
                  ? "rounded-2xl bg-error/12 p-3 text-error"
                  : "rounded-2xl bg-accent/12 p-3 text-accent"
            }
          >
            {isExpense ? <TrendingDown size={20} /> : <TrendingUp size={20} />}
          </div>

          <p className="text-sm font-bold uppercase tracking-widest text-foreground/40">
            {label}
          </p>
        </div>

        <div className="mt-8">
          <p className="text-3xl font-extrabold tracking-tight text-foreground">
            {formatCurrency(amount)}
          </p>
        </div>
      </div>
    </Card>
  );
}