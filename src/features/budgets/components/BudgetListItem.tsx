import Link from "next/link";
import { Pin } from "lucide-react";

import Card from "@/components/ui/Card";
import { ITEM_STRETCHED_CLASS } from "@/components/ui/item-classes";
import ProgressBar from "@/components/ui/ProgressBar";
import { TEXT } from "@/components/ui/typography";
import { calculatePercentage, formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import { describeDailyAllowance } from "../budget-pace";
import { getBudgetRemainingLabel } from "../budget-remaining-label";
import type { BudgetItem } from "../types";

/**
 * Vykreslí kartu rozpočtu: název, utracenou částku z limitu, kolik
 * zbývá, lištu čerpání a větu o tempu. Klik kamkoli otevře detail.
 */
export default function BudgetListItem({
  budget,
  walletId,
}: {
  budget: BudgetItem;
  walletId: string;
}) {
  const progress = calculatePercentage(budget.spentAmount, budget.totalAmount);
  const remaining = getBudgetRemainingLabel(
    budget.spentAmount,
    budget.totalAmount,
  );
  const dailyAllowance = describeDailyAllowance(budget.pace);

  return (
    <Card
      as="article"
      edge="bleed"
      interactive
      padding="none"
      className="group relative overflow-hidden"
    >
      <div className="flex flex-col gap-4 px-5 py-6 md:px-8">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className={cn(TEXT.heading, "min-w-0 wrap-break-word")}>
            <Link
              href={`/${walletId}/rozpocty/${budget.id}`}
              className={ITEM_STRETCHED_CLASS}
            >
              {budget.name}
            </Link>
          </h2>

          {/*
           * Při najetí dostane karta `surface-hover`, stejnou barvu jako
           * `primary-subtle`, odznak proto přepne na `badge-hover`.
           */}
          {budget.pinned && (
            <p
              className={cn(
                TEXT.caption,
                "font-bold inline-flex items-center gap-1 rounded-full bg-primary-subtle px-2.5 py-0.5 text-primary transition-colors group-hover:bg-badge-hover group-hover:text-badge-hover-primary",
              )}
            >
              <Pin size={12} aria-hidden="true" />
              Na Přehledu
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          {/* Velké číslo je utracená částka, zbývající je menší vpravo. */}
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className={cn(TEXT.title, "text-foreground")}>
              {formatCurrency(budget.spentAmount)}
            </span>

            <span className={cn(TEXT.text, "text-foreground-muted")}>
              utraceno z {formatCurrency(budget.totalAmount)}
              <span className="sr-only"> ({progress} %)</span>
            </span>
          </p>

          {/* Červenou vyhrazujeme pro problém, tedy překročený limit. */}
          <p
            className={cn(
              TEXT.strong,
              "first-letter:uppercase",
              remaining.isOver ? "text-danger" : "text-foreground",
            )}
          >
            {remaining.text}
          </p>
        </div>

        <ProgressBar
          value={progress}
          tone={remaining.isOver ? "danger" : "default"}
          color={remaining.isOver ? undefined : budget.color}
          className="h-3"
        />

        {dailyAllowance && (
          <p className={cn(TEXT.text, "text-foreground-muted")}>
            {dailyAllowance}
          </p>
        )}
      </div>
    </Card>
  );
}
