import Link from "next/link";

import { Check, Pin, Repeat } from "lucide-react";

import { ITEM_STRETCHED_CLASS } from "@/components/ui/itemClasses";
import ProgressRing from "@/components/ui/ProgressRing";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { calculatePercentage, formatCurrency } from "@/lib/formatters";
import { roundMoneyAmount } from "@/lib/amount";
import Card from "@/components/ui/Card";
import { cn } from "@/lib/utils";

import { formatMonthLocative } from "../goalForecast";
import { recurringDepositLabel } from "../savings-display";
import type { SavingsGoalListEntry } from "../types";
import { HEADING } from "@/components/ui/headings";

// Odznak stavu cíle; barvu podkladu a textu doplní konkrétní odznak.
const BADGE_CLASS =
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold transition-colors";

// Krátký stav pod částkou: odhad splnění, nebo kolik zbývá.
function describeStatus({ goal, forecast }: SavingsGoalListEntry): string {
  // Splnění ukazuje odznak; tady jen případné přeplnění.
  if (forecast.isReached) {
    const over = roundMoneyAmount(goal.currentAmount - goal.targetAmount);

    return over > 0
      ? `Naspořeno o ${formatCurrency(over)} víc`
      : "Naspořeno přesně podle cíle";
  }

  if (forecast.estimatedMonthKey !== null) {
    return `Splníš ${formatMonthLocative(forecast.estimatedMonthKey)}`;
  }

  return `Zbývá ${formatCurrency(forecast.remaining)}`;
}

/**
 * Dlaždice cíle na stránce Spoření (rozhodnutí 23). Kruh místo
 * vodorovné lišty odlišuje cíle (plní se) od rozpočtů (čerpají se).
 * Klik otevře detail cíle; připnutí, úprava a smazání jsou v detailu
 * (rozhodnutí 27).
 */
export default function SavingsGoalListItem({
  entry,
  walletId,
}: {
  entry: SavingsGoalListEntry;
  walletId: string;
}) {
  const { goal, forecast } = entry;

  const progress = calculatePercentage(goal.currentAmount, goal.targetAmount);

  const depositLabel = recurringDepositLabel(goal.recurringDeposits);

  const hasBadges = goal.pinned || forecast.isReached || depositLabel !== null;

  return (
    <Card
      as="article"
      interactive
      padding="none"
      className="group relative overflow-hidden"
    >
      <div className="flex h-full flex-col gap-5 p-5 md:p-6">
        {/*
         * Nahoře název a částky vlevo, kruh plnění vpravo – dlaždice
         * využije šířku a text není namačkaný pod kruhem.
         */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            {/* Ikona cíle u názvu (S1b). */}
            <h2 className={cn(HEADING.card, "flex min-w-0 items-center gap-2")}>
              <CategoryIcon icon={goal.icon} color={goal.color} size={24} />

              {/* Odkaz na detail roztažený přes celou dlaždici (rozhodnutí 27). */}
              <Link
                href={`/${walletId}/sporeni/${goal.id}`}
                className={cn(ITEM_STRETCHED_CLASS, "truncate")}
              >
                {goal.name}
              </Link>
            </h2>

            <p className="mt-3 text-2xl font-black tracking-tight text-foreground">
              {formatCurrency(goal.currentAmount)}
            </p>

            <p className="text-sm font-bold text-foreground-muted">
              z {formatCurrency(goal.targetAmount)}
            </p>
          </div>

          {/* Kruh v barvě cíle (S1b). */}
          <ProgressRing value={progress} size={80} color={goal.color}>
            {/* Procenta přečte čtečka z textu dlaždice, kruh je skrytý. */}
            {forecast.isReached ? (
              <Check
                size={28}
                strokeWidth={3}
                color={goal.color}
                aria-hidden="true"
              />
            ) : (
              <span className="text-base font-black text-foreground">
                {progress} %
              </span>
            )}
          </ProgressRing>
        </div>

        <p className="text-sm font-bold text-foreground-muted">
          <span className="sr-only">Naspořeno {progress} %. </span>
          {describeStatus(entry)}
        </p>

        {/*
         * Stav cíle jako odznaky v patičce (rozhodnutí 27), dole i u
         * dlaždic s kratším obsahem. Při najetí karta dostane
         * `surface-hover`, který má stejnou barvu jako `primary-subtle`;
         * odznaky proto při najetí přepnou na `badge-hover` a nesplynou.
         */}
        {hasBadges && (
          <div className="mt-auto flex flex-wrap gap-1.5">
            {forecast.isReached && (
              <p className={cn(BADGE_CLASS, "bg-success-subtle text-success")}>
                <Check size={12} strokeWidth={3} aria-hidden="true" />
                Splněno
              </p>
            )}

            {/* Pravidelné vklady (SAV-6); spravují se v záložce Pravidelné vklady. */}
            {depositLabel && (
              <p
                className={cn(
                  BADGE_CLASS,
                  "bg-surface-subtle text-foreground-muted group-hover:bg-badge-hover",
                )}
              >
                <Repeat size={12} aria-hidden="true" />
                <span className="sr-only">Pravidelný vklad: </span>
                {depositLabel}
              </p>
            )}

            {goal.pinned && (
              <p
                className={cn(
                  BADGE_CLASS,
                  "bg-primary-subtle text-primary group-hover:bg-badge-hover group-hover:text-badge-hover-primary",
                )}
              >
                <Pin size={12} aria-hidden="true" />
                Na Přehledu
              </p>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
