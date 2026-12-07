import Link from "next/link";

import { Pin } from "lucide-react";

import { ITEM_STRETCHED_CLASS } from "@/components/ui/itemClasses";

import ProgressBar from "@/components/ui/ProgressBar";

import { roundMoneyAmount } from "@/lib/amount";
import { calculatePercentage, formatCurrency } from "@/lib/formatters";

import Card from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { BudgetItem } from "../types";
import { HEADING } from "@/components/ui/headings";

export default function BudgetListItem({
  budget,
  walletId,
}: {
  budget: BudgetItem;
  walletId: string;
}) {
  const progress = calculatePercentage(budget.spentAmount, budget.totalAmount);

  /*
   * Červená jen pro problém (rozhodnutí 19): až překročený limit, ne už
   * blízko něj. Procenta jsou oříznutá na 100, proto se porovnávají částky.
   */
  const isOverLimit =
    roundMoneyAmount(budget.spentAmount - budget.totalAmount) > 0;

  return (
    <Card
      as="article"
      edge="bleed"
      interactive
      padding="none"
      className="group relative overflow-hidden"
    >
      <div className="px-5 py-6 md:px-8">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            {/*
             * Název jako nadpis karty, ne verzálkami (R3). Odkaz na detail
             * je roztažený přes celou kartu (rozhodnutí 27).
             */}
            <h2 className={cn(HEADING.card, "truncate")}>
              <Link
                href={`/${walletId}/rozpocty/${budget.id}`}
                className={ITEM_STRETCHED_CLASS}
              >
                {budget.name}
              </Link>
            </h2>

            {/*
             * Připnutí je vidět stále jako odznak. Při najetí karta
             * dostane `surface-hover` (stejná barva jako `primary-subtle`),
             * odznak proto přepne na `badge-hover` a nesplyne.
             */}
            {budget.pinned && (
              <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary-subtle px-2.5 py-0.5 text-xs font-bold text-primary transition-colors group-hover:bg-badge-hover group-hover:text-badge-hover-primary">
                <Pin size={12} aria-hidden="true" />
                Na Přehledu
              </p>
            )}

            <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
              <p className="text-3xl font-black tracking-tight text-foreground">
                {formatCurrency(budget.spentAmount)}
              </p>

              {/*
               * Velké číslo je utracená částka, ne zbývající.
               */}
              <p className="text-sm font-bold text-foreground-muted">
                utraceno z {formatCurrency(budget.totalAmount)}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <div className="mb-2 flex justify-between text-xs font-bold text-foreground-muted">
            <span>Stav čerpání</span>

            <span className={cn(isOverLimit && "text-danger")}>
              {progress} %
            </span>
          </div>

          <ProgressBar
            value={progress}
            tone={isOverLimit ? "danger" : "default"}
            className="h-3"
          />
        </div>

        {budget.note && (
          <p className="mt-4 text-sm font-bold italic text-foreground-muted">
            {budget.note}
          </p>
        )}
      </div>
    </Card>
  );
}
