import CategoryIcon from "@/features/categories/components/CategoryIcon";
import ProgressBar from "@/components/ui/ProgressBar";

import {
  calculatePercentage,
  formatCurrency,
} from "@/lib/formatters";

import { cn } from "@/lib/utils";
import { BudgetCategoryDetail } from "../types";

export default function BudgetCategoryItem({
  category,
}: {
  category: BudgetCategoryDetail;
}) {
  const percent = calculatePercentage(
    category.spent,
    category.total,
  );

  const remaining =
    category.total - category.spent;

  const isOver = remaining < 0;

  const tone: "default" | "success" | "danger" =
    category.status === "danger"
      ? "danger"
      : category.status === "safe"
        ? "success"
        : "default";

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 py-4">
      <CategoryIcon
        icon={category.icon}
        color={category.color}
        size={40}
      />

      <div className="min-w-0">
        <p className="truncate font-extrabold text-foreground">
          {category.name}
        </p>

        <ProgressBar
          value={percent}
          tone={tone}
          className="mt-2"
        />
      </div>

      <div className="shrink-0 text-right">
        <p className="font-black text-foreground">
          {formatCurrency(category.spent)}
        </p>

        <p
          className={cn(
            "text-xs font-bold uppercase",
            isOver
              ? "text-danger"
              : "text-foreground-muted",
          )}
        >
          {isOver
            ? `překročeno o ${formatCurrency(
              Math.abs(remaining),
            )}`
            : `zbývá ${formatCurrency(remaining)}`}
        </p>
      </div>
    </div>
  );
}