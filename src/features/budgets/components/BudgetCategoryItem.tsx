import ProgressBar from "@/components/ui/ProgressBar";
import { TEXT } from "@/components/ui/typography";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { calculatePercentage, formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import { getBudgetRemainingLabel } from "../budget-remaining-label";
import type { BudgetCategoryDetail } from "../types";

/**
 * Vykreslí řádek kategorie v detailu rozpočtu s lištou čerpání a tím,
 * kolik z limitu kategorie zbývá.
 */
export default function BudgetCategoryItem({
  category,
}: {
  category: BudgetCategoryDetail;
}) {
  const percent = calculatePercentage(category.spent, category.total);
  const remainingLabel = getBudgetRemainingLabel(
    category.spent,
    category.total,
  );

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 py-4">
      <CategoryIcon icon={category.icon} color={category.color} size={40} />

      <div className="min-w-0">
        <p className={cn(TEXT.item, "wrap-break-word text-foreground")}>
          {category.name}
        </p>

        {/* Lišta má barvu kategorie, překročení ukazuje červený popisek vpravo. */}
        <ProgressBar value={percent} color={category.color} className="mt-2" />
      </div>

      <div className="shrink-0 text-right">
        <p className={cn(TEXT.item, "text-foreground")}>
          {formatCurrency(category.spent)}
        </p>

        <p
          className={cn(
            TEXT.caption,
            remainingLabel.isOver ? "text-danger" : "text-foreground-muted",
          )}
        >
          {remainingLabel.text}
        </p>
      </div>
    </div>
  );
}
