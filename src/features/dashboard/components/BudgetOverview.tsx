import Link from "next/link";
import { ChevronRight } from "lucide-react";

import Card from "@/components/ui/Card";
import ProgressBar from "@/components/ui/ProgressBar";
import { TEXT } from "@/components/ui/typography";
import { getBudgetRemainingLabel } from "@/features/budgets/budget-remaining-label";
import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import {
  calculatePercentage,
  capitalizeFirstLetter,
  formatCurrency,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";

import type { DashboardBudget, DashboardBudgetCategory } from "../types";
import {
  DASHBOARD_CARD_LINK_CLASS,
  DASHBOARD_LINKED_CARD_CLASS,
  DashboardCardDetailLink,
} from "./card-link";

/**
 * Vykreslí kartu Rozpočet: utracenou částku, lištu čerpání a pod čarou
 * kategorie s nejvyšší útratou. Bez rozpočtu nabídne jeho vytvoření.
 */
export default function BudgetOverview({
  budget,
  walletId,
}: {
  budget: DashboardBudget | null;
  walletId: string;
}) {
  if (!budget) {
    return (
      <Card>
        <h2 className={TEXT.heading}>Rozpočet</h2>

        <p className={cn(TEXT.text, "mt-2 text-foreground-muted")}>
          Pro tento měsíc nemáš nastavený rozpočet.
        </p>

        <Link
          href={`/${walletId}/rozpocty`}
          className={cn("mt-4", DASHBOARD_CARD_LINK_CLASS)}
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
  const remainingLabel = getBudgetRemainingLabel(
    budget.spentAmount,
    budget.totalAmount,
  );
  const isOverspent = remainingLabel.isOver;

  return (
    <Card interactive className={DASHBOARD_LINKED_CARD_CLASS}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className={TEXT.label}>Rozpočet</p>

          <h2 className={cn(TEXT.heading, "mt-1 wrap-break-word")}>
            {budget.name}
          </h2>
        </div>

        <DashboardCardDetailLink
          href={`/${walletId}/rozpocty/${budget.id}`}
          label={`Detail rozpočtu ${budget.name}`}
        />
      </div>

      {/* Velké číslo je utracená částka, kolik zbývá, řekne věta pod lištou. */}
      <div className="mt-4 flex flex-wrap items-baseline gap-x-2">
        <p className={TEXT.title}>{formatCurrency(budget.spentAmount)}</p>

        <p className={cn(TEXT.text, "text-foreground-muted")}>
          utraceno z {formatCurrency(budget.totalAmount)}
        </p>
      </div>

      {/* Červenou vyhrazujeme pro problém, tedy překročený limit. */}
      <ProgressBar
        value={spentPercent}
        tone={isOverspent ? "danger" : "default"}
        color={isOverspent ? undefined : budget.color}
        className="mt-4"
      />

      <p
        className={cn(
          TEXT.caption,
          "mt-2",
          isOverspent && "font-bold text-danger",
        )}
      >
        {capitalizeFirstLetter(remainingLabel.text)}
      </p>

      {budget.categories.length > 0 && (
        <ul className="mt-6 space-y-5 border-t border-border pt-6">
          {budget.categories.map((category) => (
            <CategoryRow key={category.id} category={category} />
          ))}
        </ul>
      )}
    </Card>
  );
}

/*
 * Překročený limit kategorie ukážeme červenou částkou, lištu necháme
 * v barvě kategorie jako v kartě Výdaje podle kategorií.
 */
function CategoryRow({ category }: { category: DashboardBudgetCategory }) {
  // Přesně vyčerpaný limit problém není, překročený ano.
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
          <p className={cn(TEXT.strong, "wrap-break-word")}>{category.name}</p>

          <p className={cn(TEXT.text, "shrink-0 text-foreground-muted")}>
            <span
              className={cn(
                TEXT.strong,
                isOver ? "text-danger" : "text-foreground",
              )}
            >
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
