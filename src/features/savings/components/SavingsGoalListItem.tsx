import Link from "next/link";

import { Check, Pin } from "lucide-react";

import { ITEM_STRETCHED_CLASS } from "@/components/ui/itemClasses";
import ProgressRing from "@/components/ui/ProgressRing";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { calculatePercentage, formatCurrency } from "@/lib/formatters";
import { roundMoneyAmount } from "@/lib/amount";
import Card from "@/components/ui/Card";
import { cn } from "@/lib/utils";

import { formatMonthLocative } from "../goalForecast";
import type { SavingsGoalListEntry } from "../types";
import { HEADING } from "@/components/ui/headings";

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

  return (
    <Card
      as="article"
      interactive
      padding="none"
      className="group relative overflow-hidden"
    >
      <div className="flex h-full flex-col gap-4 p-5 md:p-6">
        <div className="flex items-start justify-between gap-4">
          {/* Kruh v barvě cíle (S1b). */}
          <ProgressRing value={progress} color={goal.color}>
            {/* Procenta přečte čtečka z textu dlaždice, kruh je skrytý. */}
            {forecast.isReached ? (
              <Check
                size={30}
                strokeWidth={3}
                color={goal.color}
                aria-hidden="true"
              />
            ) : (
              <span className="text-lg font-black text-foreground">
                {progress} %
              </span>
            )}
          </ProgressRing>
        </div>

        <div className="min-w-0">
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

          {/* Stav cíle je vidět stále jako odznak (rozhodnutí 27). */}
          {(goal.pinned || forecast.isReached) && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {forecast.isReached && (
                <p className="inline-flex items-center gap-1 rounded-full bg-success-subtle px-2.5 py-0.5 text-xs font-bold text-success">
                  <Check size={12} strokeWidth={3} aria-hidden="true" />
                  Splněno
                </p>
              )}

              {goal.pinned && (
                <p className="inline-flex items-center gap-1 rounded-full bg-primary-subtle px-2.5 py-0.5 text-xs font-bold text-primary">
                  <Pin size={12} aria-hidden="true" />
                  Na Přehledu
                </p>
              )}
            </div>
          )}

          <p className="mt-2 text-sm font-bold text-foreground-muted">
            <span className="text-xl font-black text-foreground">
              {formatCurrency(goal.currentAmount)}
            </span>{" "}
            z {formatCurrency(goal.targetAmount)}
          </p>

          <p className="mt-1 text-sm font-bold text-foreground-muted">
            <span className="sr-only">Naspořeno {progress} %. </span>
            {describeStatus(entry)}
          </p>
        </div>
      </div>
    </Card>
  );
}
