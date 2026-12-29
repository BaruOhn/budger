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
import DashboardEmptyCard from "./DashboardEmptyCard";
import DashboardLinkedCard from "./DashboardLinkedCard";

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
      <DashboardEmptyCard
        title="Rozpočet"
        description="Pro tento měsíc nemáš nastavený rozpočet."
        href={`/${walletId}/rozpocty`}
        linkLabel="Vytvořit rozpočet"
      />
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
    <DashboardLinkedCard
      label="Rozpočet"
      name={budget.name}
      href={`/${walletId}/rozpocty/${budget.id}`}
      linkLabel={`Detail rozpočtu ${budget.name}`}
    >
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
    </DashboardLinkedCard>
  );
}
