import type { ReactNode } from "react";

import { AMOUNT_TONE_CLASS } from "@/components/ui/amount-tone";
import { LIST_FRAME_CLASS } from "@/components/ui/item-classes";
import { CARD_EDGE_INDENT } from "@/components/ui/page-gutter";
import { TEXT } from "@/components/ui/typography";
import { roundMoneyAmount } from "@/lib/amount";
import { formatSignedCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

/**
 * Vykreslí skupinu pohybů (den v Transakcích, měsíc v detailu cíle):
 * nadpis se součtem vpravo a pod ním řádky `MovementRow`.
 */
export default function MovementGroup({
  title,
  amounts,
  children,
}: {
  title: string;
  // Částky řádků se znaménkem, ze kterých spočítáme součet skupiny.
  amounts: number[];
  children: ReactNode;
}) {
  // Součet zaokrouhlíme na haléře kvůli chybě desetinných čísel.
  const total = roundMoneyAmount(
    amounts.reduce((sum, amount) => sum + amount, 0),
  );

  return (
    <section>
      <div
        className={cn(
          "mr-bleed flex items-center justify-between gap-4 py-3",
          // Součet vpravo stojí nad částkami v seznamu.
          "pr-4 md:pr-6",
          CARD_EDGE_INDENT,
        )}
      >
        <h2 className={cn(TEXT.strong, "text-foreground-muted")}>{title}</h2>

        {/* U jediného pohybu by součet jen opakoval jeho částku. */}
        {amounts.length > 1 && (
          <span
            className={cn(
              TEXT.strong,
              "whitespace-nowrap",
              total === 0
                ? "text-foreground-muted"
                : AMOUNT_TONE_CLASS[total > 0 ? "income" : "expense"],
            )}
          >
            {formatSignedCurrency(total)}
          </span>
        )}
      </div>

      <ul className={LIST_FRAME_CLASS}>{children}</ul>
    </section>
  );
}
