import Link from "next/link";
import { ChevronRight } from "lucide-react";

import Card from "@/components/ui/Card";
import ProgressBar from "@/components/ui/ProgressBar";
import { calculatePercentage, formatCurrency } from "@/lib/formatters";

import { getBudgetRemainingLabel } from "@/features/budgets/budgetRemainingLabel";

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
          ? remainingLabel.text.charAt(0).toUpperCase() +
            remainingLabel.text.slice(1)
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

function CategoryRow({ category }: { category: DashboardBudgetCategory }) {
  const tone =
    category.status === "danger"
      ? "danger"
      : category.status === "safe"
        ? "success"
        : "default";

  return (
    <li>
      <div className="flex items-baseline justify-between gap-4">
        <p className="truncate text-sm font-bold text-foreground">
          {category.name}
        </p>

        <p className="shrink-0 text-sm font-bold text-foreground-muted">
          <span className="text-foreground">
            {formatCurrency(category.spentAmount)}
          </span>{" "}
          / {formatCurrency(category.limitAmount)}
        </p>
      </div>

      <ProgressBar
        value={category.progressPercent}
        tone={tone}
        className="mt-2 h-1.5"
      />
    </li>
  );
}
