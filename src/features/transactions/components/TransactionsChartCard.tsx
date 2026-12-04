"use client";

import { useMemo } from "react";
import { X } from "lucide-react";

import DoughnutChart from "@/components/charts/DoughnutChart";
import type { SearchParamsSnapshot } from "@/components/ui/useMonthNavigation";

import { calculatePercentage, formatCurrency } from "@/lib/formatters";
import type { MonthKey } from "@/lib/history/period";
import { cn } from "@/lib/utils";
import { displayColor } from "@/lib/displayColor";

import type { CategoryTotal, TransactionFilters } from "../filterTransactions";
import type { TransactionType } from "../types";

import CategoryTrendChart from "./CategoryTrendChart";

export interface TagFilterOption {
  id: string;
  label: string;
  color: string;
}

interface TransactionsChartCardProps {
  walletId: string;
  type: TransactionType;
  onTypeChange: (type: TransactionType) => void;

  // Součty kategorií pro graf (už po filtru štítků).
  items: CategoryTotal[];

  tags: TagFilterOption[];
  filters: TransactionFilters;
  onToggleCategory: (id: string) => void;
  onToggleTag: (id: string) => void;
  onReset: () => void;

  shownCount: number;
  totalCount: number;

  // Pro graf vybraných kategorií po měsících.
  selectedMonth: MonthKey;
  availableMonths: readonly MonthKey[];
  searchParams: SearchParamsSnapshot;
}

const TYPE_OPTIONS: { value: TransactionType; label: string }[] = [
  { value: "expense", label: "Výdaje" },
  { value: "income", label: "Příjmy" },
];

/**
 * Koláčový graf kategorií, který zároveň slouží jako filtr.
 *
 * - Kliknutí na výseč nebo řádek legendy zobrazí jen transakce
 *   dané kategorie (další kliknutí přidá/odebere další kategorii).
 * - Štítky pod grafem zúží graf i seznam na transakce s vybraným
 *   štítkem. Kategorie a štítky se kombinují přes „a zároveň“.
 * - Při výběru kategorie se pod grafem ukáže její útrata po měsících.
 */
export default function TransactionsChartCard({
  walletId,
  type,
  onTypeChange,
  items,
  tags,
  filters,
  onToggleCategory,
  onToggleTag,
  onReset,
  shownCount,
  totalCount,
  selectedMonth,
  availableMonths,
  searchParams,
}: TransactionsChartCardProps) {
  const total = items.reduce((sum, item) => sum + item.amount, 0);

  const hasCategorySelection = filters.categoryIds.length > 0;

  const isFiltered = hasCategorySelection || filters.tagIds.length > 0;

  // Při výběru kategorií ukazuje střed grafu jejich součet.
  const selectedTotal = items
    .filter((item) => filters.categoryIds.includes(item.categoryId))
    .reduce((sum, item) => sum + item.amount, 0);

  const segments = useMemo(
    () =>
      items.map((item) => ({
        label: item.categoryName,
        value: item.amount,
        color: item.categoryColor,
        dimmed:
          hasCategorySelection &&
          !filters.categoryIds.includes(item.categoryId),
      })),
    [items, hasCategorySelection, filters.categoryIds],
  );

  return (
    // Sahá k pravému okraji stránky, proto je zaoblená jen vlevo.
    <section className="rounded-l-3xl bg-surface p-5 md:p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-black tracking-tight text-foreground md:text-xl">
          Podle kategorií
        </h2>

        <div
          role="group"
          aria-label="Typ transakcí v grafu"
          className="flex rounded-full bg-surface-subtle p-1"
        >
          {TYPE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={type === option.value}
              onClick={() => onTypeChange(option.value)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-bold transition-colors",
                type === option.value
                  ? "bg-surface text-foreground shadow-sm"
                  : "text-foreground-muted hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <p className="rounded-3xl bg-surface-subtle px-5 py-10 text-center text-sm font-medium text-foreground-muted">
          {type === "expense"
            ? "V tomto výběru nejsou žádné výdaje."
            : "V tomto výběru nejsou žádné příjmy."}
        </p>
      ) : (
        <div className="grid items-center gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <div className="relative mx-auto size-60">
            <DoughnutChart
              ariaLabel={
                type === "expense"
                  ? "Výdaje podle kategorií"
                  : "Příjmy podle kategorií"
              }
              segments={segments}
              className="size-full"
              cutout="62%"
              tooltipValueFormatter={formatCurrency}
              onSegmentClick={(index) =>
                onToggleCategory(items[index].categoryId)
              }
            />

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <p className="text-xs font-bold text-foreground-muted">
                {hasCategorySelection
                  ? "Vybráno"
                  : type === "expense"
                    ? "Výdaje"
                    : "Příjmy"}
              </p>

              <p className="mt-0.5 max-w-36 text-lg font-black text-foreground">
                {formatCurrency(hasCategorySelection ? selectedTotal : total)}
              </p>

              {hasCategorySelection && (
                <p className="text-xs font-bold text-foreground-muted">
                  z {formatCurrency(total)}
                </p>
              )}
            </div>
          </div>

          {/*
           * Kompaktní legenda (tečka, název, částka, podíl). Při více
           * kategoriích ve dvou sloupcích, aby nepřerostla graf.
           */}
          <ul
            className={cn(
              "grid gap-1",
              items.length > 6 && "sm:grid-cols-2 sm:gap-x-4",
            )}
          >
            {items.map((item) => {
              const isSelected = filters.categoryIds.includes(item.categoryId);

              return (
                <li key={item.categoryId}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onToggleCategory(item.categoryId)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                      isSelected
                        ? "bg-primary-subtle"
                        : "hover:bg-surface-hover",
                      hasCategorySelection && !isSelected && "opacity-50",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="size-3 shrink-0 rounded-full"
                      style={{
                        backgroundColor: displayColor(item.categoryColor),
                      }}
                    />

                    <span className="min-w-0 flex-1 truncate text-sm font-bold text-foreground">
                      {item.categoryName}
                    </span>

                    <span className="shrink-0 whitespace-nowrap text-sm font-black text-foreground">
                      {formatCurrency(item.amount)}
                    </span>

                    {/* Šířka pro „100 %“ – v užším sloupci se zalamovalo. */}
                    <span className="w-11 shrink-0 whitespace-nowrap text-right text-xs font-bold text-foreground-muted">
                      {calculatePercentage(item.amount, total)} %
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {hasCategorySelection && (
        <CategoryTrendChart
          walletId={walletId}
          type={type}
          categoryIds={filters.categoryIds}
          tagIds={filters.tagIds}
          selectedMonth={selectedMonth}
          availableMonths={availableMonths}
          searchParams={searchParams}
        />
      )}

      <div className="mt-6 space-y-4 border-t border-border pt-5">
        {tags.length > 0 && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4">
            <p className="shrink-0 pt-1.5 text-sm font-bold text-foreground-muted">
              Štítky
            </p>

            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => {
                const isSelected = filters.tagIds.includes(tag.id);

                return (
                  <button
                    key={tag.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onToggleTag(tag.id)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border px-3 py-1.5",
                      "text-sm font-bold transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                      isSelected
                        ? "border-primary/40 bg-primary-subtle text-primary"
                        : "border-border bg-surface-subtle text-foreground-muted hover:bg-surface-hover hover:text-foreground",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: displayColor(tag.color) }}
                    />

                    {tag.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p
            aria-live="polite"
            className="text-sm font-bold text-foreground-muted"
          >
            {isFiltered
              ? `Zobrazeno ${shownCount} z ${totalCount} transakcí`
              : "Kliknutím na kategorii zobrazíš jen její transakce."}
          </p>

          {isFiltered && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-primary transition-colors hover:bg-primary-subtle"
            >
              <X size={15} aria-hidden="true" />
              Zrušit výběr
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
