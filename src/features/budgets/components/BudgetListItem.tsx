import Link from "next/link";

import { Pin } from "lucide-react";

import { ITEM_STRETCHED_CLASS } from "@/components/ui/itemClasses";

import ProgressBar from "@/components/ui/ProgressBar";

import { calculatePercentage, formatCurrency } from "@/lib/formatters";

import Card from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

import { describeDailyAllowance } from "../budgetPace";
import { getBudgetRemainingLabel } from "../budgetRemainingLabel";
import { BudgetItem } from "../types";

/**
 * Karta rozpočtu na stránce Rozpočty. Nahoře název (a odznak připnutí),
 * pod ním vlevo utracená částka z limitu a vpravo kolik zbývá, lišta
 * čerpání a věta o tempu: kolik jde do konce měsíce utratit na den.
 * Klik kamkoli otevře detail rozpočtu (rozhodnutí 27).
 */
export default function BudgetListItem({
  budget,
  walletId,
}: {
  budget: BudgetItem;
  walletId: string;
}) {
  const progress = calculatePercentage(budget.spentAmount, budget.totalAmount);

  // „zbývá 3 800 Kč“, „vyčerpáno“, nebo „překročeno o …“ (červeně).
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
      /*
       * Na mobilu samostatná karta odsazená i zprava a zaoblená dokola
       * (14. 12. 2026) – plátno tam má zaoblené oba horní rohy a karta
       * u pravého kraje se s nimi bila. Od tabletu sahá k okraji jako
       * ostatní seznamy (pravidlo T1).
       */
      className="group relative overflow-hidden max-md:mr-4 max-md:rounded-r-surface"
    >
      <div className="flex flex-col gap-4 px-5 py-6 md:px-8">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          {/*
           * Název jako nadpis karty, ne verzálkami (R3). Odkaz na detail
           * je roztažený přes celou kartu (rozhodnutí 27).
           */}
          <h2 className={cn(TEXT.heading, "min-w-0 break-words")}>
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

        {/* Vlevo utraceno z limitu, vpravo kolik zbývá. */}
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <p className="flex flex-wrap items-baseline gap-x-2">
            {/* Velké číslo je utracená částka, ne zbývající (FE-20). */}
            <span className={cn(TEXT.title, "text-foreground")}>
              {formatCurrency(budget.spentAmount)}
            </span>

            <span className={cn(TEXT.text, "text-foreground-muted")}>
              utraceno z {formatCurrency(budget.totalAmount)}
              <span className="sr-only"> ({progress} %)</span>
            </span>
          </p>

          {/* Červená jen pro problém (rozhodnutí 19): překročený limit. */}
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

        {/* Lišta v barvě rozpočtu, při překročení červená (rozhodnutí 19). */}
        <ProgressBar
          value={progress}
          tone={remaining.isOver ? "danger" : "default"}
          color={remaining.isOver ? undefined : budget.editData.color}
          className="h-3"
        />

        {dailyAllowance && (
          <p className={cn(TEXT.text, "text-foreground-muted")}>
            {dailyAllowance}
          </p>
        )}

        {budget.note && (
          <p className={cn(TEXT.text, "italic text-foreground-muted")}>
            {budget.note}
          </p>
        )}
      </div>
    </Card>
  );
}
