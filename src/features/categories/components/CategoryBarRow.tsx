import type { ReactNode } from "react";

import ProgressBar from "@/components/ui/ProgressBar";
import { TEXT } from "@/components/ui/typography";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import type { CategoryIconId } from "../category-icon-preset";
import CategoryIcon from "./CategoryIcon";

// Malou nenulovou částku ukážeme aspoň takto širokým pruhem, aby nezmizel.
const MIN_VISIBLE_PERCENT = 2;

/**
 * Vykreslí řádek karty s útratou kategorie: ikonu, název, částku a pod
 * nimi pruh v barvě kategorie.
 *
 * Řádek nemá vlastní `li`, aby ho karta mohla celý obalit odkazem.
 */
export default function CategoryBarRow({
  category,
  name,
  amount,
  amountNote,
  isOver = false,
  percent,
  children,
}: {
  // `null` u souhrnného řádku „Ostatní“, který vlastní ikonu ani barvu nemá.
  category: { icon: CategoryIconId; color: string } | null;
  name: string;
  amount: number;
  // Tlumený údaj za částkou, např. limit nebo podíl v procentech.
  amountNote?: ReactNode;
  // Překročený limit ukáže červená částka, pruh zůstane v barvě kategorie.
  isOver?: boolean;
  percent: number;
  // Doplňující řádek pod pruhem.
  children?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3">
      {category ? (
        <CategoryIcon icon={category.icon} color={category.color} size={36} />
      ) : (
        <span
          aria-hidden="true"
          className="size-9 shrink-0 rounded-inner bg-surface-subtle"
        />
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p
            className={cn(
              TEXT.strong,
              "min-w-0 wrap-break-word text-foreground",
            )}
          >
            {name}
          </p>

          <p
            className={cn(
              TEXT.strong,
              "shrink-0 whitespace-nowrap",
              isOver ? "text-danger" : "text-foreground",
            )}
          >
            {formatCurrency(amount)}
            {amountNote}
          </p>
        </div>

        {/*
         * Řádek s odkazem (`group/row`) má při najetí stejnou barvu jako
         * podklad pruhu, proto podklad na tu chvíli změníme.
         */}
        <ProgressBar
          value={amount > 0 ? Math.max(percent, MIN_VISIBLE_PERCENT) : 0}
          tone="muted"
          color={category?.color}
          className="mt-1.5 h-2 transition-colors group-hover/row:bg-surface-subtle"
        />

        {children}
      </div>
    </div>
  );
}
