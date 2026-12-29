"use client";

import { useState } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { FOCUS_RING } from "@/components/ui/focus-ring";
import ProgressBar from "@/components/ui/ProgressBar";
import { TEXT } from "@/components/ui/typography";
import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { calculatePercentage, formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import type { CategoryComparison } from "../year-summary";

// Kolik kategorií ukážeme, než uživatel rozbalí celý seznam.
const VISIBLE_COUNT = 8;

/**
 * Vykreslí výdaje podle kategorií vybraného roku a pod každou částku
 * a změnu proti porovnávanému roku. Lišta ukazuje podíl na největší
 * kategorii, sčítáme jen srovnatelné měsíce obou let.
 */
export default function CategoryComparisonCard({
  categories,
  year,
  compareYear,
}: {
  categories: CategoryComparison[];
  year: number;
  compareYear: number | null;
}) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? categories : categories.slice(0, VISIBLE_COUNT);
  const maxAmount = Math.max(...categories.map((item) => item.amount), 0);

  return (
    <Card>
      <h2 className={TEXT.label}>Výdaje podle kategorií</h2>

      {categories.length === 0 ? (
        <EmptyState
          className="mt-3"
          description={`V roce ${year} zatím nejsou žádné výdaje.`}
        />
      ) : (
        <>
          <ul className="mt-4 flex flex-col gap-4">
            {visible.map((item) => (
              <li key={item.id} className="flex items-center gap-3">
                <CategoryIcon
                  icon={parseCategoryIconId(item.icon, "expense")}
                  color={item.color}
                  size={32}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p
                      className={cn(
                        TEXT.strong,
                        "wrap-break-word text-foreground",
                      )}
                    >
                      {item.name}
                    </p>

                    <p
                      className={cn(
                        TEXT.strong,
                        "shrink-0 whitespace-nowrap text-foreground",
                      )}
                    >
                      {formatCurrency(item.amount)}
                    </p>
                  </div>

                  <ProgressBar
                    value={calculatePercentage(item.amount, maxAmount)}
                    color={item.color}
                    className="mt-1.5 h-2"
                  />

                  {/* Změnu ukážeme neutrálně, víc výdajů nemusí být problém. */}
                  {compareYear !== null && item.compareAmount !== null && (
                    <div
                      className={cn(
                        TEXT.caption,
                        "mt-1 flex items-center justify-between gap-3",
                      )}
                    >
                      <span className="wrap-break-word">
                        {compareYear}: {formatCurrency(item.compareAmount)}
                      </span>

                      {item.change !== null && item.change !== 0 && (
                        <span className="flex shrink-0 items-center gap-0.5">
                          {item.change > 0 ? (
                            <ArrowUpRight size={14} aria-hidden="true" />
                          ) : (
                            <ArrowDownRight size={14} aria-hidden="true" />
                          )}
                          {item.change > 0 ? "+" : "−"}
                          {Math.abs(item.change)} %
                        </span>
                      )}

                      {/* Bez výdaje v porovnávaném roce procento spočítat nejde. */}
                      {item.change === null && (
                        <span className="shrink-0">nové</span>
                      )}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {categories.length > VISIBLE_COUNT && (
            <button
              type="button"
              onClick={() => setShowAll((current) => !current)}
              className={cn(
                TEXT.strong,
                "mt-4 text-foreground-muted transition-colors hover:text-foreground",
                "focus-visible:rounded-small",
                FOCUS_RING.button,
              )}
            >
              {showAll
                ? "Zobrazit méně"
                : `Zobrazit všechny (${categories.length})`}
            </button>
          )}
        </>
      )}
    </Card>
  );
}
