import CategoryIcon from "@/features/categories/components/CategoryIcon";
import ProgressBar from "@/components/ui/ProgressBar";

import { calculatePercentage, formatCurrency } from "@/lib/formatters";

import { cn } from "@/lib/utils";
import { BudgetCategoryDetail } from "../types";
import { getBudgetRemainingLabel } from "../budget-remaining-label";
import { TEXT } from "@/components/ui/typography";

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
        <p className={cn(TEXT.item, "break-words text-foreground")}>
          {category.name}
        </p>

        {/*
         * Pruh v barvě kategorie jako na Přehledu; překročení ukazuje
         * červený popisek vpravo (rozhodnutí 19: červená jen pro problém).
         */}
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
