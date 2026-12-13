"use client";

import { useMemo } from "react";
import { X } from "lucide-react";

import DoughnutChart from "@/components/charts/DoughnutChart";
import type { SearchParamsSnapshot } from "@/components/ui/useMonthNavigation";

import { calculatePercentage, formatCurrency } from "@/lib/formatters";
import type { MonthKey } from "@/lib/history/period";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import SegmentedControl, {
  type SegmentedOption,
} from "@/components/ui/SegmentedControl";
import { cn } from "@/lib/utils";
import { displayColor } from "@/lib/displayColor";

import type { CategoryTotal, TransactionFilters } from "../filterTransactions";
import type { TransactionType } from "../types";

import { FilterChip } from "@/components/ui/FilterChip";
import UserAvatar from "@/components/ui/UserAvatar";
import type { RecordAuthor } from "@/lib/recordAuthor";
import TagOptionList from "@/features/tags/components/TagOptionList";

import CategoryTrendChart from "./CategoryTrendChart";
import { HEADING } from "@/components/ui/headings";

export interface TagFilterOption {
  id: string;
  label: string;
  color: string;
}

// Člen sdílené peněženky ve filtru (NEW-8 S6) a počet jeho transakcí.
export interface MemberFilterOption {
  author: RecordAuthor;
  count: number;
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

  // Počet vkladů a výběrů v měsíci a přepnutí filtru Spoření (SAV-4).
  savingsCount: number;
  onToggleSavings: () => void;

  // Členové sdílené peněženky (NEW-8 S6); v nesdílené prázdné.
  members: MemberFilterOption[];
  onToggleMember: (id: string) => void;

  onReset: () => void;

  shownCount: number;
  totalCount: number;

  // Pro graf vybraných kategorií po měsících.
  selectedMonth: MonthKey;
  availableMonths: readonly MonthKey[];
  searchParams: SearchParamsSnapshot;
}

// Příjmy zeleně jako ve formulářích (rozhodnutí 19).
const TYPE_OPTIONS: readonly SegmentedOption<TransactionType>[] = [
  { value: "expense", label: "Výdaje" },
  { value: "income", label: "Příjmy", tone: "success" },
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
  savingsCount,
  onToggleSavings,
  members,
  onToggleMember,
  onReset,
  shownCount,
  totalCount,
  selectedMonth,
  availableMonths,
  searchParams,
}: TransactionsChartCardProps) {
  const total = items.reduce((sum, item) => sum + item.amount, 0);

  const hasCategorySelection = filters.categoryIds.length > 0;

  const isFiltered =
    hasCategorySelection ||
    filters.tagIds.length > 0 ||
    filters.savings ||
    filters.authorIds.length > 0;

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
    /*
     * Sahá k pravému okraji stránky, proto je zaoblená jen vlevo. Karta
     * je kontejner (`@container`): graf vedle legendy se řídí šířkou
     * karty, ne okna – s rozbaleným sidebarem je karta užší (FE-1).
     */
    <Card edge="bleed" className="@container">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className={HEADING.section}>Podle kategorií</h2>

        <SegmentedControl
          ariaLabel="Typ transakcí v grafu"
          value={type}
          onChange={onTypeChange}
          options={TYPE_OPTIONS}
        />
      </div>

      {items.length === 0 ? (
        <EmptyState
          description={
            type === "expense"
              ? "V tomto výběru nejsou žádné výdaje."
              : "V tomto výběru nejsou žádné příjmy."
          }
        />
      ) : (
        <div className="grid items-center gap-8 @2xl:grid-cols-[15rem_minmax(0,1fr)]">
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
           *
           * `grid-cols-1` = sloupec `minmax(0, 1fr)`: bez něj se sloupec
           * roztáhl podle nejdelšího názvu a legenda přetekla kartu
           * (částky uříznuté, FE-1). Omezená šířka drží částku blízko
           * názvu – přes celou kartu se oko snadno spletlo o řádek.
           *
           * Obal je vlastní kontejner: dva sloupce, až má legenda sama
           * aspoň 512 px (vedle grafu bývá užší než karta).
           */}
          <div className="@container min-w-0">
            <ul
              className={cn(
                "grid w-full grid-cols-1 gap-1",
                items.length > 6
                  ? "max-w-3xl @lg:grid-cols-2 @lg:gap-x-4"
                  : "max-w-md",
              )}
            >
              {items.map((item) => {
                const isSelected = filters.categoryIds.includes(
                  item.categoryId,
                );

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

                      {/* Dlouhý název se zalomí, nezkrátí (FE-1). */}
                      <span className="min-w-0 flex-1 break-words text-sm font-bold text-foreground">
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
        {/*
         * Vklady a výběry nemají kategorii, v grafu nejsou – zobrazí se
         * tímto přepínačem (spolu s vybranými kategoriemi přes „nebo“).
         */}
        {(savingsCount > 0 || filters.savings) && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <p className="shrink-0 text-sm font-bold text-foreground-muted">
              Spoření
            </p>

            <div>
              <FilterChip
                label="Vklady a výběry"
                count={savingsCount}
                active={filters.savings}
                onClick={onToggleSavings}
              />
            </div>
          </div>
        )}

        {/*
         * Členové sdílené peněženky (NEW-8 S6): jen transakce, které
         * vybraní členové přidali. Řádek jen ve sdílené peněžence.
         */}
        {members.length > 0 && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4">
            <p className="shrink-0 pt-1.5 text-sm font-bold text-foreground-muted">
              Členové
            </p>

            <div className="flex flex-wrap gap-2">
              {members.map(({ author, count }) => (
                <FilterChip
                  key={author.userId}
                  label={author.name ?? author.email ?? "Člen peněženky"}
                  count={count}
                  active={filters.authorIds.includes(author.userId)}
                  onClick={() => onToggleMember(author.userId)}
                  leading={
                    <UserAvatar
                      size="xs"
                      decorative
                      name={author.name}
                      email={author.email}
                      colors={author.avatarColors}
                    />
                  }
                />
              ))}
            </div>
          </div>
        )}

        {tags.length > 0 && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4">
            <p className="shrink-0 pt-1.5 text-sm font-bold text-foreground-muted">
              Štítky
            </p>

            {/* Stejné štítky a výběr jako v oknech transakcí. */}
            <TagOptionList
              tags={tags.map((tag) => ({ ...tag, archived: false }))}
              selectedIds={filters.tagIds}
              onToggle={onToggleTag}
            />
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
    </Card>
  );
}
