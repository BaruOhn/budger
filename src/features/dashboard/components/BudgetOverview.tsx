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

import { getBudgetRemainingLabel } from "@/features/budgets/budget-remaining-label";
import { cn } from "@/lib/utils";

import type { DashboardBudget, DashboardBudgetCategory } from "../types";
import {
  DASHBOARD_CARD_LINK_CLASS,
  DashboardCardDetailLink,
  DASHBOARD_LINKED_CARD_CLASS,
} from "./card-link";
import { TEXT } from "@/components/ui/typography";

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
        <h2 className={TEXT.heading}>Rozpočet</h2>

        <p className={cn(TEXT.text, "text-foreground-muted mt-2")}>
          Pro tento měsíc nemáš nastavený rozpočet.
        </p>

        <Link
          href={`/${walletId}/rozpocty`}
          className={`mt-4 ${DASHBOARD_CARD_LINK_CLASS}`}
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

          <h2 className={cn(TEXT.heading, "mt-1 break-words")}>
            {budget.name}
          </h2>
        </div>

        <DashboardCardDetailLink
          href={`/${walletId}/rozpocty/${budget.id}`}
          label={`Detail rozpočtu ${budget.name}`}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-baseline gap-x-2">
        {/*
         * Velké číslo je vyčerpaná částka (přání uživatelky 9. 12. 2026),
         * kolik zbývá, je pod lištou.
         */}
        <p className={TEXT.title}>{formatCurrency(budget.spentAmount)}</p>

        <p className={cn(TEXT.text, "text-foreground-muted")}>
          utraceno z {formatCurrency(budget.totalAmount)}
        </p>
      </div>

      {/* Lišta v barvě rozpočtu, při překročení červená (rozhodnutí 19). */}
      <ProgressBar
        value={spentPercent}
        tone={isOverspent ? "danger" : "default"}
        color={isOverspent ? undefined : budget.color}
        className="mt-4"
      />

      {/*
       * Kolik zbývá, nebo o kolik je limit překročený (červeně; s haléři,
       * aby nevzniklo „Překročeno o 0 Kč“).
       */}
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
          <p className={cn(TEXT.strong, "break-words")}>{category.name}</p>

          <p className={cn(TEXT.text, "text-foreground-muted shrink-0")}>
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
