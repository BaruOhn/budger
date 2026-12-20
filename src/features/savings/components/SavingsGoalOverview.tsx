import type { ReactNode } from "react";

import { Lightbulb, PartyPopper } from "lucide-react";

import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import ProgressRing from "@/components/ui/ProgressRing";
import { roundMoneyAmount } from "@/lib/amount";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import { cn } from "@/lib/utils";
import { displayColorWithAlpha } from "@/lib/display-color";
import {
  calculatePercentage,
  capitalizeFirstLetter,
  formatCurrency,
} from "@/lib/formatters";

import { formatMonthLocative, type GoalForecast } from "../goal-forecast";
import type { SavingsGoal } from "../types";
import { TEXT } from "@/components/ui/typography";

function describeWindow(monthsUsed: number): string {
  return monthsUsed === 1
    ? "za poslední měsíc"
    : `za poslední ${monthsUsed} měsíce`;
}

// Nadpis a vysvětlení řádku stavu podle odhadu splnění.
function describeStatus(
  goal: SavingsGoal,
  forecast: GoalForecast,
): { title: string; detail: string | null } {
  if (forecast.isReached) {
    // Zaokrouhlení na haléře: rozdíl desetinných čísel nesmí vyjít 200,0000001.
    const over = roundMoneyAmount(goal.currentAmount - goal.targetAmount);

    return {
      title: "Cíl je splněný",
      detail: `${over > 0 ? `Naspořeno o ${formatCurrency(over)} víc. ` : ""}Co dál s penězi?`,
    };
  }

  if (forecast.estimatedMonthKey !== null && forecast.monthlyAverage !== null) {
    return {
      title: `Splníš ${formatMonthLocative(forecast.estimatedMonthKey)}`,
      // Bez věty „Zbývá naspořit …“ (přání uživatelky 9. 12. 2026).
      detail: `Když budeš dál odkládat průměrně ${formatCurrency(forecast.monthlyAverage)} měsíčně jako ${describeWindow(forecast.monthsUsed)}.`,
    };
  }

  // Bez odhadu: nadpis o odhadu, ne „Zbývá naspořit …“ (9. 12. 2026).
  if (forecast.monthsUsed > 0) {
    return {
      title: "Odhad splnění zatím chybí",
      detail: `${capitalizeFirstLetter(describeWindow(forecast.monthsUsed))} se do cíle nic neodložilo, proto odhad splnění chybí.`,
    };
  }

  return {
    title: "Odhad splnění zatím chybí",
    detail: "Odhad splnění bude po prvním celém měsíci spoření.",
  };
}

/**
 * Horní část detailu cíle (rozhodnutí 23, podle předlohy uživatelky):
 * velký kruh plnění s ikonou cíle uprostřed, pod ním naspořená částka
 * z cíle a řádek stavu s odhadem splnění.
 */
export default function SavingsGoalOverview({
  goal,
  forecast,
  nextSteps,
  amountAddon,
}: {
  goal: SavingsGoal;
  forecast: GoalForecast;

  // Obsah pod částkou a procenty (štítek pravidelného vkladu, SAV-6).
  amountAddon?: ReactNode;

  /*
   * Co dál se splněným cílem (SAV-9): peníze použít (vybrat vše),
   * cíl zvýšit, nebo ho smazat. Ukáže se jen u splněného cíle.
   */
  nextSteps?: {
    onUseMoney: () => void;
    onRaiseTarget: () => void;
    onDelete: () => void;

    /*
     * Jen když cíl má aktivní pravidelné vklady (SAV-6); počet určuje
     * tvar popisku tlačítka.
     */
    pauseRecurringDeposits?: { count: number; onPause: () => void };
  };
}) {
  const progress = calculatePercentage(goal.currentAmount, goal.targetAmount);

  const status = describeStatus(goal, forecast);

  return (
    <section aria-label="Stav cíle" className="flex flex-col gap-8">
      {/*
       * Stejný pravý okraj jako hlavička – kruh je na středu pod nadpisem
       * a tlačítky, ne posunutý k okraji obrazovky (karty pod ním sahají
       * k okraji, T1).
       */}
      <div
        className={cn(
          "flex flex-col items-center text-center",
          PAGE_GUTTER_RIGHT,
        )}
      >
        {/*
         * Kruh a ikona v barvě cíle (S1b); podklad ikony je barva cíle
         * s průhledností 20 % (hex „33“), aby ikona vynikla.
         */}
        <ProgressRing
          value={progress}
          size={208}
          strokeWidth={14}
          color={goal.color}
        >
          <div
            className="flex size-37 items-center justify-center rounded-full"
            style={{ backgroundColor: displayColorWithAlpha(goal.color, 20) }}
          >
            <CategoryIcon icon={goal.icon} color={goal.color} size={76} />
          </div>
        </ProgressRing>

        {/* Částka nahoře, procenta pod ní jako podnadpis (přání uživatelky). */}
        <p className="mt-6 flex flex-wrap items-baseline justify-center gap-x-2">
          <span className={cn(TEXT.display, "text-foreground")}>
            {formatCurrency(goal.currentAmount)}
          </span>

          <span className={cn(TEXT.text, "text-foreground-muted")}>
            / {formatCurrency(goal.targetAmount)}
          </span>
        </p>

        <p className={cn(TEXT.text, "mt-1 text-foreground-muted")}>
          Naspořeno {progress} %
        </p>

        {amountAddon && <div className="mt-4">{amountAddon}</div>}
      </div>

      {/* Řádek stavu: odhad splnění jako informační tip. */}
      <Card as="div" edge="bleed" className="flex items-start gap-4">
        {forecast.isReached ? (
          // Splněný cíl (SAV-9): oslava místo tipu.
          <div className="flex size-12 shrink-0 items-center justify-center rounded-inner bg-success-subtle text-success">
            <PartyPopper size={22} aria-hidden="true" />
          </div>
        ) : (
          <div className="flex size-12 shrink-0 items-center justify-center rounded-inner bg-primary-subtle text-primary">
            {/* Žárovka – řádek je informační tip (přání uživatelky). */}
            <Lightbulb size={22} aria-hidden="true" />
          </div>
        )}

        <div className="min-w-0 flex-1 self-center">
          <p className={cn(TEXT.heading, "text-foreground")}>{status.title}</p>

          {status.detail && (
            <p className={cn(TEXT.text, "mt-0.5 text-foreground-muted")}>
              {status.detail}
            </p>
          )}

          {forecast.isReached && nextSteps && (
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                size="sm"
                className="w-auto px-4"
                onClick={nextSteps.onUseMoney}
              >
                Použít peníze
              </Button>

              <Button
                variant="secondary"
                size="sm"
                className="w-auto px-4"
                onClick={nextSteps.onRaiseTarget}
              >
                Zvýšit cíl
              </Button>

              {nextSteps.pauseRecurringDeposits && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-auto px-4"
                  onClick={nextSteps.pauseRecurringDeposits.onPause}
                >
                  {nextSteps.pauseRecurringDeposits.count === 1
                    ? "Pozastavit pravidelný vklad"
                    : "Pozastavit pravidelné vklady"}
                </Button>
              )}

              <Button
                variant="danger"
                size="sm"
                className="w-auto px-4"
                onClick={nextSteps.onDelete}
              >
                Smazat cíl
              </Button>
            </div>
          )}
        </div>
      </Card>
    </section>
  );
}
