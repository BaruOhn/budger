import Card from "@/components/ui/Card";
import ProgressBar from "@/components/ui/ProgressBar";
import { TEXT } from "@/components/ui/typography";
import { roundMoneyAmount } from "@/lib/amount";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import type { BudgetPace } from "../budget-pace";

// Na rozdíl od `calculatePercentage` nezaokrouhlujeme, ryska potřebuje přesnou polohu.
function toPercent(amount: number, total: number): number {
  if (total <= 0) {
    return 0;
  }

  return Math.max(0, Math.min((amount / total) * 100, 100));
}

function PaceComparison({ aheadOfPace }: { aheadOfPace: number }) {
  // Rozdíl pod 50 haléřů bereme jako přesně podle plánu.
  if (Math.round(aheadOfPace) === 0) {
    return <>Utrácíš přesně podle plánu.</>;
  }

  return (
    <>
      Zatím utrácíš {aheadOfPace > 0 ? "rychleji" : "pomaleji"}, než je plán k
      dnešku.
    </>
  );
}

/*
 * Stav rozpočtu popíšeme jednou větou, samostatné údaje by se hůř chápaly.
 * Rozdíl proti plánu v korunách neuvádíme, ukazuje ho ryska a na začátku
 * měsíce by se pletl s částkou na den.
 */
function PaceSummary({
  remaining,
  pace,
}: {
  remaining: number;
  pace: BudgetPace;
}) {
  if (remaining < 0) {
    return (
      <>
        Limit je překročený o{" "}
        <span className="text-danger">{formatCurrency(-remaining)}</span>.
      </>
    );
  }

  if (pace.period === "past") {
    return <>Z rozpočtu zůstalo {formatCurrency(remaining)}.</>;
  }

  if (pace.period === "future") {
    return <>Zbývá {formatCurrency(remaining)}.</>;
  }

  if (pace.perDayRemaining === null) {
    return <>Limit je vyčerpaný.</>;
  }

  return (
    <>
      Zbývá {formatCurrency(remaining)}, tedy{" "}
      {formatCurrency(pace.perDayRemaining)} na každý zbývající den.
      {pace.aheadOfPace !== null && (
        <>
          {" "}
          <PaceComparison aheadOfPace={pace.aheadOfPace} />
        </>
      )}
    </>
  );
}

/**
 * Vykreslí souhrn čerpání v detailu rozpočtu. Lišta ukazuje utraceno
 * z limitu a v aktuálním měsíci na ní ryska označuje, kolik by k dnešku
 * bylo utraceno při rovnoměrném čerpání. Výplň za ryskou znamená, že
 * uživatel utrácí rychleji než podle plánu.
 */
export default function BudgetPaceCard({
  total,
  spent,
  pace,
  color,
}: {
  total: number;
  spent: number;
  pace: BudgetPace;

  // Barva rozpočtu pro lištu čerpání.
  color: string;
}) {
  // Rozdíl desetinných čísel nesmí vyjít např. -0,0000001.
  const remaining = roundMoneyAmount(total - spent);
  const isOver = remaining < 0;
  const spentPercent = toPercent(spent, total);
  const plannedPercent =
    pace.plannedToDate !== null ? toPercent(pace.plannedToDate, total) : null;

  // Částky místo procent: zaokrouhlená procenta se na začátku měsíce shodují.
  const barLabel =
    `Utraceno ${formatCurrency(spent)} z ${formatCurrency(total)}` +
    (pace.plannedToDate !== null
      ? `, podle plánu by k dnešku mělo být ${formatCurrency(pace.plannedToDate)}.`
      : ".");

  return (
    <Card edge="bleed">
      <h2 className={TEXT.heading}>Čerpání</h2>

      <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
        <span className={cn(TEXT.display, "text-foreground")}>
          {formatCurrency(spent)}
        </span>

        <span className={cn(TEXT.text, "text-foreground-muted")}>
          utraceno z {formatCurrency(total)}
        </span>
      </p>

      <div role="img" aria-label={barLabel} className="relative mt-5">
        {/* Červenou vyhrazujeme pro překročený limit, jinak má lišta barvu rozpočtu. */}
        <ProgressBar
          value={spentPercent}
          tone={isOver ? "danger" : "default"}
          color={isOver ? undefined : color}
          className="h-4"
        />

        {plannedPercent !== null && (
          <>
            {/* Ryska přesahuje lištu nahoru i dolů, aby byla vidět i přes výplň. */}
            <span
              aria-hidden="true"
              className="absolute -top-1 -bottom-1 w-1 -translate-x-1/2 rounded-full bg-foreground"
              style={{ left: `${plannedPercent}%` }}
            />

            {/* U okrajů se popisek zarovná dovnitř, aby nepřetekl. */}
            <span
              aria-hidden="true"
              className={cn(
                TEXT.caption,
                "absolute top-full mt-2 whitespace-nowrap",
                plannedPercent < 15
                  ? "translate-x-0"
                  : plannedPercent > 85
                    ? "-translate-x-full"
                    : "-translate-x-1/2",
              )}
              style={{ left: `${plannedPercent}%` }}
            >
              plán k dnešku
            </span>
          </>
        )}
      </div>

      {/* Pod ryskou je popisek, proto větší odstup. */}
      <p
        className={cn(
          TEXT.text,
          "leading-relaxed text-foreground-muted",
          plannedPercent !== null ? "mt-9" : "mt-5",
        )}
      >
        <PaceSummary remaining={remaining} pace={pace} />
      </p>
    </Card>
  );
}
