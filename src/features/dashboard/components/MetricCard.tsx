import Card from "@/components/ui/Card";
import { formatCurrency } from "@/shared/lib/formatters";
import { TrendingUp, TrendingDown, WalletCards, LucideIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";

interface MetricCardProps {
  label: string;
  amount: number;
  tone?: "income" | "expense" | "neutral";
  icon?: LucideIcon;
  subLabel?: string;
}

export function MetricCard({ label, amount, tone = "neutral", icon: Icon, subLabel }: MetricCardProps) {
  const isIncome = tone === "income";
  const isExpense = tone === "expense";

  // Vybereme ikonu a barvu podle tonu
  const DefaultIcon = isExpense ? TrendingDown : isIncome ? TrendingUp : WalletCards;
  const ActiveIcon = Icon || DefaultIcon;

  const iconStyles = cn(
    "rounded-2xl p-3 transition-colors",
    isIncome && "bg-success/10 text-success",
    isExpense && "bg-error/10 text-error",
    tone === "neutral" && "bg-accent/10 text-accent"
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

      <div className="mt-8">
        {subLabel && <p className="text-[10px] font-bold uppercase tracking-tighter text-foreground-muted/60">{subLabel}</p>}
        <p className="text-3xl font-black tracking-tight text-foreground">
          {formatCurrency(amount)}
        </p>
      </div>
    </Card>
  );
}