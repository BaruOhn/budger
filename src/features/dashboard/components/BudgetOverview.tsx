import Link from "next/link";
import { ChevronRight } from "lucide-react";

import Card from "@/components/ui/Card";
import ProgressBar from "@/components/ui/ProgressBar";
import { TEXT } from "@/components/ui/typography";
import { getBudgetRemainingLabel } from "@/features/budgets/budget-remaining-label";
import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import CategoryBarRow from "@/features/categories/components/CategoryBarRow";
import {
  calculatePercentage,
  capitalizeFirstLetter,
  formatCurrency,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";

import type { DashboardBudget } from "../types";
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
            <li key={category.id}>
              <CategoryBarRow
                category={{
                  icon: parseCategoryIconId(category.icon, "expense"),
                  color: category.color,
                }}
                name={category.name}
                amount={category.spentAmount}
                amountNote={
                  <span className={cn(TEXT.text, "text-foreground-muted")}>
                    {" "}
                    / {formatCurrency(category.limitAmount)}
                  </span>
                }
                // Přesně vyčerpaný limit problém není, překročený ano.
                isOver={category.spentAmount > category.limitAmount}
                percent={category.progressPercent}
              />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
