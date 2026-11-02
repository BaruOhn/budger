import Card from "@/components/ui/Card";
import { formatCurrency } from "@/lib/formatters";
import {
  TrendingUp,
  TrendingDown,
  WalletCards,
  LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  label: string;
  amount: number;
  tone?: "income" | "expense" | "neutral";
  icon?: LucideIcon;
}

export function MetricCard({
  label,
  amount,
  tone = "neutral",
  icon: Icon,
}: MetricCardProps) {
  const isIncome = tone === "income";
  const isExpense = tone === "expense";

  const DefaultIcon = isExpense
    ? TrendingDown
    : isIncome
      ? TrendingUp
      : WalletCards;

  const ActiveIcon = Icon || DefaultIcon;

  const iconStyles = cn(
    "rounded-3xl p-3 transition-colors",
    isIncome && "bg-success-subtle text-success",
    isExpense && "bg-danger-subtle text-danger",
    tone === "neutral" && "bg-primary-subtle text-primary",
  );

  return (
    <Card className="flex h-full flex-col justify-between p-6">
      <div className="flex items-center gap-3">
        <div className={iconStyles}>
          <ActiveIcon size={20} />
        </div>

        <p className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
          {label}
        </p>
      </div>

      <p className="text-3xl font-black tracking-tight text-foreground mt-4">
        {formatCurrency(amount)}
      </p>
    </Card>
  );
}
