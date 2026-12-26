import type { ReactNode } from "react";
import { Lightbulb, PartyPopper } from "lucide-react";

import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import ProgressRing from "@/components/ui/ProgressRing";
import { TEXT } from "@/components/ui/typography";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { roundMoneyAmount } from "@/lib/amount";
import { displayColorWithAlpha } from "@/lib/display-color";
import {
  calculatePercentage,
  capitalizeFirstLetter,
  formatCurrency,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";

import { formatMonthLocative, type GoalForecast } from "../goal-forecast";
import type { SavingsGoal } from "../types";

function describeWindow(monthsUsed: number): string {
  return monthsUsed === 1
    ? "za poslední měsíc"
    : `za poslední ${monthsUsed} měsíce`;
}

// Vrátí nadpis a vysvětlení řádku stavu podle odhadu splnění.
function describeStatus(
  goal: SavingsGoal,
  forecast: GoalForecast,
): { title: string; detail: string | null } {
  if (forecast.isReached) {
    // Rozdíl zaokrouhlíme, desetinná čísla by dala např. 200,0000001.
    const over = roundMoneyAmount(goal.currentAmount - goal.targetAmount);

    return {
      title: "Cíl je splněný",
      detail: `${over > 0 ? `Naspořeno o ${formatCurrency(over)} víc. ` : ""}Co dál s penězi?`,
    };
  }

  if (forecast.estimatedMonthKey !== null && forecast.monthlyAverage !== null) {
    return {
      title: `Splníš ${formatMonthLocative(forecast.estimatedMonthKey)}`,
      detail: `Když budeš dál odkládat průměrně ${formatCurrency(forecast.monthlyAverage)} měsíčně jako ${describeWindow(forecast.monthsUsed)}.`,
    };
  }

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
 * Vykreslí horní část detailu cíle: kruh plnění s ikonou cíle, naspořenou
 * částku a řádek stavu s odhadem splnění. U splněného cíle nabídne, co
 * dál s penězi.
 */
export default function SavingsGoalOverview({
  goal,
  forecast,
  nextSteps,
  amountAddon,
}: {
  goal: SavingsGoal;
  forecast: GoalForecast;

  // Obsah pod částkou, např. odkaz na pravidelné vklady.
  amountAddon?: ReactNode;

  // Akce u splněného cíle: peníze použít, cíl zvýšit, nebo smazat.
  nextSteps?: {
    onUseMoney: () => void;
    onRaiseTarget: () => void;
    onDelete: () => void;

    // Jen u aktivních pravidelných vkladů, počet určí tvar popisku.
    pauseRecurringDeposits?: { count: number; onPause: () => void };
  };
}) {
  const progress = calculatePercentage(goal.currentAmount, goal.targetAmount);
  const status = describeStatus(goal, forecast);
  const hasNextSteps = forecast.isReached && nextSteps !== undefined;

  return (
    <section aria-label="Stav cíle" className="flex flex-col gap-8">
      {/* Pravý okraj dáme jako u hlavičky, aby byl kruh na středu pod nadpisem. */}
      <div
        className={cn(
          "flex flex-col items-center text-center",
          PAGE_GUTTER_RIGHT,
        )}
      >
        {/* Barvu cíle pod ikonou ztlumíme na 20 %, aby ikona vynikla. */}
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

      <Card
        as="div"
        edge="bleed"
        className={cn(
          "flex items-start gap-4",
          // Na mobilu by se tlačítka vedle ikony zalamovala, kartu proto vycentrujeme.
          hasNextSteps &&
            "max-sm:flex-col max-sm:items-center max-sm:gap-3 max-sm:text-center",
        )}
      >
        {forecast.isReached ? (
          <div className="flex size-12 shrink-0 items-center justify-center rounded-inner bg-success-subtle text-success">
            <PartyPopper size={22} aria-hidden="true" />
          </div>
        ) : (
          <div className="flex size-12 shrink-0 items-center justify-center rounded-inner bg-primary-subtle text-primary">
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

          {hasNextSteps && (
            <div className="mt-4 flex flex-wrap gap-2 max-sm:justify-center">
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
