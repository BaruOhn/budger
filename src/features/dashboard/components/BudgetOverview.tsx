import Link from "next/link";
import { ChevronRight } from "lucide-react";

import Card from "@/components/ui/Card";
import ProgressBar from "@/components/ui/ProgressBar";
import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import {
  calculatePercentage,
  capitalizeFirstLetter,
  formatCurrency,
} from "@/lib/formatters";

import { getBudgetRemainingLabel } from "@/features/budgets/budgetRemainingLabel";
import { cn } from "@/lib/utils";

import type { DashboardBudget, DashboardBudgetCategory } from "../types";

const linkClassName =
  "inline-flex items-center gap-1 text-sm font-bold text-primary transition-colors hover:text-primary-hover";

/**
 * Rozpočet měsíce a čerpání jeho kategorií v jedné kartě.
 *
 * Dřív byly ve dvou kartách (rozpočet a boční „Podle kategorií“),
 * přestože obě zobrazovaly tentýž rozpočet.
 */
export function BudgetOverview({
  budget,
  walletId,
}: {
  budget: DashboardBudget | null;
  walletId: string;
}) {
  if (!budget) {
    return (
      <Card>
        <h2 className="text-lg font-black tracking-tight text-foreground">
          Rozpočet
        </h2>

        <p className="mt-2 text-sm font-medium text-foreground-muted">
          Pro tento měsíc nemáš nastavený rozpočet.
        </p>

        <Link
          href={`/${walletId}/rozpocty`}
          className={`mt-4 ${linkClassName}`}
        >
          Vytvořit rozpočet
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </Card>
    );
  }

  const spentPercent = calculatePercentage(
    budget.spentAmount,
    budget.totalAmount,
  );

  const remainingAmount = Math.max(budget.totalAmount - budget.spentAmount, 0);

  const remainingLabel = getBudgetRemainingLabel(
    budget.spentAmount,
    budget.totalAmount,
  );

  const isOverspent = remainingLabel.isOver;

  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
            Rozpočet
          </p>

          <h2 className="mt-1 truncate text-lg font-black tracking-tight text-foreground">
            {budget.name}
          </h2>
        </div>

        <Link
          href={`/${walletId}/rozpocty/${budget.id}`}
          className={`shrink-0 ${linkClassName}`}
        >
          Detail
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-4 flex flex-wrap items-baseline gap-x-2">
        <p className="text-3xl font-black tracking-tight text-foreground">
          {formatCurrency(remainingAmount)}
        </p>

        <p className="text-sm font-bold text-foreground-muted">
          zbývá z {formatCurrency(budget.totalAmount)}
        </p>
      </div>

      <ProgressBar
        value={spentPercent}
        tone={isOverspent ? "danger" : "default"}
        className="mt-4"
      />

      <p className="mt-2 text-xs font-bold text-foreground-muted">
        {/* Překročení s haléři, aby nevzniklo „Překročeno o 0 Kč“. */}
        {isOverspent
          ? capitalizeFirstLetter(remainingLabel.text)
          : `Vyčerpáno ${spentPercent} %`}
      </p>

      {budget.categories.length > 0 && (
        <ul className="mt-6 space-y-4 border-t border-border pt-5">
          {budget.categories.map((category) => (
            <CategoryRow key={category.id} category={category} />
          ))}
        </ul>
      )}
    </Card>
  );
}

/*
 * Řádek kategorie má barvu a ikonu kategorie jako karta Výdaje podle
 * kategorií. Překročený limit ukazuje červená částka (rozhodnutí 19:
 * červená jen pro problém), pruh zůstává v barvě kategorie.
 */
function CategoryRow({ category }: { category: DashboardBudgetCategory }) {
  // Přesně vyčerpaný limit není problém, překročený ano.
  const isOver = category.spentAmount > category.limitAmount;

  return (
    <li className="flex items-center gap-3">
      <CategoryIcon
        icon={parseCategoryIconId(category.icon, "expense")}
        color={category.color}
        size={36}
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-4">
          <p className="truncate text-sm font-bold text-foreground">
            {category.name}
          </p>

          <p className="shrink-0 text-sm font-bold text-foreground-muted">
            <span className={cn(isOver ? "text-danger" : "text-foreground")}>
              {formatCurrency(category.spentAmount)}
            </span>{" "}
            / {formatCurrency(category.limitAmount)}
          </p>
        </div>

        <ProgressBar
          value={category.progressPercent}
          color={category.color}
          className="mt-1.5 h-2"
        />
      </div>
    </li>
  );
}
