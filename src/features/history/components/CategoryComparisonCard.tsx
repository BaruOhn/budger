"use client";

import { useState } from "react";

import { ArrowDownRight, ArrowUpRight } from "lucide-react";

import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import ProgressBar from "@/components/ui/ProgressBar";
import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { calculatePercentage, formatCurrency } from "@/lib/formatters";

import type { CategoryComparison } from "../year-summary";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

// Kolik kategorií je vidět, než uživatel rozbalí celý seznam.
const VISIBLE_COUNT = 8;

/**
 * Výdaje podle kategorií (H3, rozhodnutí 33): za vybraný rok od
 * největšího výdaje, lišta podle podílu na největší kategorii (jako
 * karta Výdaje podle kategorií na Přehledu), vpravo změna proti
 * porovnávanému roku a pod názvem jeho částka. Počítá se za srovnatelné
 * měsíce obou let (u aktuálního roku jen uplynulé).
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
      <p className={TEXT.label}>Výdaje podle kategorií</p>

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
                      className={cn(TEXT.strong, "break-words text-foreground")}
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

                  {/* Porovnávaný rok a změna – neutrálně, bez červené. */}
                  {compareYear !== null && item.compareAmount !== null && (
                    <div
                      className={cn(
                        TEXT.caption,
                        "mt-1 flex items-center justify-between gap-3",
                      )}
                    >
                      <span className="break-words">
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
