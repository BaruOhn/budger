import ProgressBar from "@/components/ui/ProgressBar";
import Card from "@/components/ui/Card";
import { formatCurrency, calculatePercentage } from "@/shared/lib/formatters";
import { BudgetHistoryItem as Item } from "../types";

export default function BudgetHistoryItem({ item }: { item: Item }) {
  const percent = calculatePercentage(item.spent, item.total);
  const isOver = percent > 100;

  return (
    <Card className="p-4 bg-surface/50 border-border/50">
      <p className="font-black text-foreground">{item.label}</p>

      <p className="mt-1 text-sm font-bold text-foreground-muted">
        Utraceno <span className="text-foreground">{formatCurrency(item.spent)}</span> 
        {" / "} 
        {formatCurrency(item.total)} ({percent}%)
      </p>

      <ProgressBar
        value={Math.min(percent, 100)}
        tone={isOver ? "danger" : "success"}
        className="mt-3"
      />
    </Card>
  );
}