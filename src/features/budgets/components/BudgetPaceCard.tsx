import ProgressBar from "@/components/ui/ProgressBar";
import { roundMoneyAmount } from "@/lib/amount";
import { formatCurrency } from "@/lib/formatters";
import Card from "@/components/ui/Card";
import { cn } from "@/lib/utils";

import type { BudgetPace } from "../budgetPace";
import { HEADING } from "@/components/ui/headings";

// Podíl částky z limitu v procentech, oříznutý na 0–100 kvůli liště.
function toPercent(amount: number, total: number): number {
  if (total <= 0) {
    return 0;
  }

  return Math.max(0, Math.min((amount / total) * 100, 100));
}

// Zvýrazněná část věty: plná barva a tučnější písmo proti tlumenému textu.
function Highlight({
  children,
  danger = false,
}: {
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <strong
      className={cn("font-black", danger ? "text-danger" : "text-foreground")}
    >
      {children}
    </strong>
  );
}

function PaceComparison({ aheadOfPace }: { aheadOfPace: number }) {
  if (Math.round(aheadOfPace) === 0) {
    return (
      <>
        Utrácíš <Highlight>přesně podle plánu</Highlight>.
      </>
    );
  }

  return (
    <>
      Zatím utrácíš{" "}
      <Highlight>{aheadOfPace > 0 ? "rychleji" : "pomaleji"}</Highlight>, než je
      plán k dnešku.
    </>
  );
}

/*
 * Stav rozpočtu jednou větou (rozhodnuto 1. 12. 2026): samostatné údaje
 * Zbývá / Na den / Tempo se při prvním čtení nedaly pochopit. Rozdíl proti
 * plánu v korunách se neuvádí – ukazuje ho ryska a na začátku měsíce se
 * pletl s částkou na den.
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
        <Highlight danger>{formatCurrency(-remaining)}</Highlight>.
      </>
    );
  }

  if (pace.period === "past") {
    return (
      <>
        Z rozpočtu zůstalo <Highlight>{formatCurrency(remaining)}</Highlight>.
      </>
    );
  }

  if (pace.period === "future") {
    return (
      <>
        Zbývá <Highlight>{formatCurrency(remaining)}</Highlight>.
      </>
    );
  }

  if (pace.perDayRemaining === null) {
    return (
      <>
        Limit je <Highlight>vyčerpaný</Highlight>.
      </>
    );
  }

  return (
    <>
      Zbývá <Highlight>{formatCurrency(remaining)}</Highlight>, tedy{" "}
      <Highlight>
        {formatCurrency(pace.perDayRemaining)} na každý zbývající den
      </Highlight>
      .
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
 * Souhrn čerpání v detailu rozpočtu (rozhodnuto 1. 12. 2026, R2: místo
 * prstence). Lišta ukazuje utraceno z limitu; v aktuálním měsíci na ní
 * ryska označuje, kolik by k dnešku bylo utraceno při rovnoměrném čerpání
 * (rozhodnutí 18). Lišta za ryskou = utrácí se rychleji než plán.
 * Čárový graf kumulativního čerpání byl na první pohled nesrozumitelný.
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
  // Zaokrouhlení na haléře: rozdíl desetinných čísel nesmí vyjít např. -0,0000001.
  const remaining = roundMoneyAmount(total - spent);

  // Červená jen pro problém (rozhodnutí 19): překročený limit.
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
    // Sahá k pravému okraji stránky jako ostatní karty a seznamy.
    <Card edge="bleed">
      <h2 className={HEADING.section}>Čerpání</h2>

      <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
        <span className="text-2xl font-black tracking-tight text-foreground md:text-4xl">
          {formatCurrency(spent)}
        </span>

        <span className="text-base font-bold text-foreground-muted">
          utraceno z {formatCurrency(total)}
        </span>
      </p>

      <div role="img" aria-label={barLabel} className="relative mt-5">
        {/* Lišta v barvě rozpočtu, při překročení červená (rozhodnutí 19). */}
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
                "absolute top-full mt-2 whitespace-nowrap text-xs font-bold text-foreground-muted",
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

      {/*
       * Pod ryskou je popisek, proto větší odstup. Písmo jako ostatní
       * popisky v kartách (15. 12. 2026, dřív 16 px tučně) a přes celou
       * šířku karty jako lišta nad ním – omezení na 672 px text
       * zbytečně zalamovalo.
       */}
      <p
        className={cn(
          "text-sm font-semibold leading-relaxed text-foreground-muted",
          plannedPercent !== null ? "mt-9" : "mt-5",
        )}
      >
        <PaceSummary remaining={remaining} pace={pace} />
      </p>
    </Card>
  );
}
