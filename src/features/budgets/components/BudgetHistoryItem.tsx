import ProgressBar from "@/components/ui/ProgressBar";
import Card from "@/components/ui/Card";

import {
  calculatePercentage,
  formatCurrency,
} from "@/lib/formatters";

import { cn } from "@/lib/utils";
import { BudgetHistoryItem as Item } from "../types";

export default function BudgetHistoryItem({
  item,
}: {
  item: Item;
}) {
  const percent = calculatePercentage(
    item.spent,
    item.total,
  );

  const isOver = percent > 100;

  return (
    <Card
      decorative={false}
      className="p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <p className="font-black text-foreground">
          {item.label}
        </p>

        <span
          className={cn(
            "text-xs font-black",
            isOver
              ? "text-danger"
              : "text-success",
          )}
        >
          {percent} %
        </span>
      </div>

      <p className="mt-2 text-sm font-bold text-foreground-muted">
        Utraceno{" "}
        <span className="text-foreground">
          {formatCurrency(item.spent)}
        </span>
        {" / "}
        {formatCurrency(item.total)}
      </p>

      <ProgressBar
        value={Math.min(percent, 100)}
        tone={isOver ? "danger" : "success"}
        className="mt-4"
      />
    </Card>
  );
}