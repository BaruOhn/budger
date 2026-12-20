"use client";

import { useMemo } from "react";
import { X } from "lucide-react";

import DoughnutChart from "@/components/charts/DoughnutChart";
import type { SearchParamsSnapshot } from "@/components/ui/useMonthNavigation";

import { calculatePercentage } from "@/lib/formatters";
import type { MonthKey } from "@/lib/history/period";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import SegmentedControl, {
  type SegmentedOption,
} from "@/components/ui/SegmentedControl";
import { cn } from "@/lib/utils";
import { displayColor } from "@/lib/displayColor";

import type { ChartType, TransactionFilters } from "../filterTransactions";

import { FilterChip } from "@/components/ui/FilterChip";
import UserAvatar from "@/components/ui/UserAvatar";
import type { RecordAuthor } from "@/lib/recordAuthor";
import TagOptionList from "@/features/tags/components/TagOptionList";

import CategoryTrendChart from "./CategoryTrendChart";
import { TEXT } from "@/components/ui/typography";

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

// Položka grafu a legendy – kategorie, nebo cíl spoření (barva z palety).
export interface ChartLegendItem {
  id: string;
  label: string;

  // Velikost výseče (nezáporná) a částka v legendě (může mít znaménko).
  value: number;
  amountLabel: string;

  color: string;

  selected: boolean;
}

export interface ChartCenter {
  label: string;
  value: string;
  caption?: string;
}

interface TransactionsChartCardProps {
  walletId: string;

  filters: TransactionFilters;

  // Typ grafu – mění jen graf, seznam ukazuje celý měsíc.
  chartType: ChartType;
  onTypeChange: (type: ChartType) => void;

  // Nabídnout Spoření v přepínači (měsíc má vklady či výběry).
  hasSavings: boolean;

  title: string;
  legend: ChartLegendItem[];
  center: ChartCenter;
  onLegendClick: (id: string) => void;

  // Výběr v legendě (kategorie, cíle) – ostatní položky se ztlumí.
  hasSelection: boolean;

  tags: TagFilterOption[];
  onToggleTag: (id: string) => void;

  // Členové sdílené peněženky (NEW-8 S6); v nesdílené prázdné.
  members: MemberFilterOption[];
  onToggleMember: (id: string) => void;

  isFiltered: boolean;
  onReset: () => void;

  shownCount: number;
  totalCount: number;

  // Pro graf vybraných kategorií po měsících.
  selectedMonth: MonthKey;
  availableMonths: readonly MonthKey[];
  searchParams: SearchParamsSnapshot;
}

/*
 * Kolik položek legendy se od 672 px karty vejde pod sebe do výšky
 * grafu (240 px, řádek ~36 px). Při více položkách se legenda skládá
 * vedle sebe, aby nebyla delší než graf.
 */
const LEGEND_COLUMN_MAX_ITEMS = 6;

// Legenda je drobný popisek (`caption`), název a částka v ní důraz. Na
// mobilu se tak vedle sebe vejdou i dvě položky.
const LEGEND_TEXT_CLASS = cn(TEXT.caption, "font-bold text-foreground");

const EMPTY_DESCRIPTION: Record<ChartType, string> = {
  expense: "V tomto výběru nejsou žádné výdaje.",
  income: "V tomto výběru nejsou žádné příjmy.",
  savings: "V tomto výběru nejsou žádné vklady ani výběry.",
};

/**
 * Graf, který zároveň slouží jako filtr (přepracováno 15. 12. 2026).
 *
 * - Přepínač Výdaje / Příjmy / Spoření mění jen graf: u výdajů
 *   a příjmů je podle kategorií, u spoření podle cílů. Seznam ukazuje
 *   celý měsíc, dokud uživatel nevybere kategorii, cíl nebo štítek.
 * - Kliknutí na výseč nebo položku legendy zobrazí jen transakce
 *   dané kategorie či cíle (další kliknutí přidá/odebere další).
 * - Štítky pod legendou (s kategoriemi souvisí) zúží graf i seznam.
 *   Kategorie a štítky se kombinují přes „a zároveň“.
 * - Při výběru kategorie se pod grafem ukáže její útrata po měsících.
 * - Členové sdílené peněženky jsou samostatný filtr pod čarou.
 */
export default function TransactionsChartCard({
  walletId,
  filters,
  chartType,
  onTypeChange,
  hasSavings,
  title,
  legend,
  center,
  onLegendClick,
  hasSelection,
  tags,
  onToggleTag,
  members,
  onToggleMember,
  isFiltered,
  onReset,
  shownCount,
  totalCount,
  selectedMonth,
  availableMonths,
  searchParams,
}: TransactionsChartCardProps) {
  const typeOptions = useMemo<SegmentedOption<ChartType>[]>(
    () => [
      { value: "expense", label: "Výdaje" },

      // Příjmy zeleně jako ve formulářích (rozhodnutí 19).
      { value: "income", label: "Příjmy", tone: "success" },
      ...(hasSavings || chartType === "savings"
        ? [{ value: "savings" as const, label: "Spoření" }]
        : []),
    ],
    [hasSavings, chartType],
  );

  const total = legend.reduce((sum, item) => sum + item.value, 0);

  const segments = useMemo(
    () =>
      legend.map((item) => ({
        label: item.label,
        value: item.value,
        color: item.color,
        dimmed: hasSelection && !item.selected,
      })),
    [legend, hasSelection],
  );

  return (
    /*
     * Sahá k pravému okraji stránky, proto je zaoblená jen vlevo. Karta
     * je kontejner (`@container`): graf vedle legendy se řídí šířkou
     * karty, ne okna – s rozbaleným sidebarem je karta užší (FE-1).
     */
    <Card edge="bleed" className="@container">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className={TEXT.heading}>{title}</h2>

        <SegmentedControl
          ariaLabel="Typ transakcí v grafu"
          value={chartType}
          onChange={onTypeChange}
          options={typeOptions}
        />
      </div>

      {legend.length === 0 ? (
        <EmptyState description={EMPTY_DESCRIPTION[chartType]} />
      ) : (
        /*
         * Graf a vedle něj (od 672 px karty) sloupec s legendou a štítky.
         * Sloupec je nejvýš 36 rem široký, aby legenda zůstala u grafu
         * a zalomila se do více řádků – na širokém monitoru v jednom
         * řádku přes celou kartu kolem zbývalo hodně prázdného místa.
         */
        <div className="grid items-center gap-8 @2xl:grid-cols-[15rem_minmax(0,36rem)]">
          <div className="relative mx-auto size-60">
            <DoughnutChart
              ariaLabel={title}
              segments={segments}
              className="size-full"
              cutout="62%"
              tooltipValueFormatter={(_value, index) =>
                legend[index].amountLabel
              }
              onSegmentClick={(index) => onLegendClick(legend[index].id)}
            />

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <p className={TEXT.caption}>{center.label}</p>

              <p
                className={cn(TEXT.heading, "mt-0.5 max-w-36 text-foreground")}
              >
                {center.value}
              </p>

              {center.caption && (
                <p className={TEXT.caption}>{center.caption}</p>
              )}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-5">
            {/*
             * Kompaktní legenda (15. 12. 2026): tečka, název, částka
             * a podíl u sebe, položky vedle sebe a celá položka se
             * zalomí na další řádek. Pod grafem na střed, vedle grafu
             * zarovnaná vlevo; vedle grafu při málo položkách jedna
             * na řádek (seznam vyplní výšku grafu).
             */}
            <ul
              className={cn(
                "flex flex-wrap justify-center gap-1 @2xl:justify-start",
                // Na mobilu do okrajů karty, aby se vešly i dvě vedle sebe.
                "max-md:-mx-3 max-md:gap-x-0",
                legend.length <= LEGEND_COLUMN_MAX_ITEMS &&
                  "@2xl:flex-col @2xl:items-start",
              )}
            >
              {legend.map((item) => (
                <li key={item.id} className="max-w-full">
                  <button
                    type="button"
                    aria-pressed={item.selected}
                    onClick={() => onLegendClick(item.id)}
                    className={cn(
                      /*
                       * Obsah teče jako text: když se položka nevejde
                       * ani na celý řádek, zalomí se za slovem názvu
                       * a částka s podílem pokračují pod ním.
                       */
                      "block max-w-full break-words rounded-inner px-2.5 py-1.5 text-left transition-colors max-md:px-1.5",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                      item.selected
                        ? "bg-primary-subtle"
                        : "hover:bg-surface-hover",
                      hasSelection && !item.selected && "opacity-50",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="mr-2 inline-block size-3 rounded-full align-[-0.0625rem] max-md:mr-1.5 max-md:size-2.5"
                      style={{ backgroundColor: displayColor(item.color) }}
                    />
                    {/* Dlouhý název se zalomí, nezkrátí na „…“ (FE-1). */}
                    <span className={LEGEND_TEXT_CLASS}>{item.label}</span>{" "}
                    <span
                      className={cn(
                        LEGEND_TEXT_CLASS,
                        "ml-1 whitespace-nowrap max-md:ml-0",
                      )}
                    >
                      {item.amountLabel}
                    </span>{" "}
                    <span
                      className={cn(TEXT.caption, "ml-0.5 whitespace-nowrap")}
                    >
                      {calculatePercentage(item.value, total)} %
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            {/*
             * Štítky hned pod legendou – s kategoriemi souvisí víc než
             * s ostatními filtry. Stejné štítky a výběr jako v oknech
             * transakcí.
             */}
            {tags.length > 0 && (
              <div className="flex justify-center px-2.5 @2xl:justify-start">
                <TagOptionList
                  tags={tags.map((tag) => ({ ...tag, archived: false }))}
                  selectedIds={filters.tagIds}
                  onToggle={onToggleTag}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {(chartType === "expense" || chartType === "income") &&
        filters.categoryIds.length > 0 && (
          <CategoryTrendChart
            walletId={walletId}
            type={chartType}
            categoryIds={filters.categoryIds}
            tagIds={filters.tagIds}
            selectedMonth={selectedMonth}
            availableMonths={availableMonths}
            searchParams={searchParams}
          />
        )}

      {/*
       * Pod čarou členové sdílené peněženky a stav výběru – jen když
       * je co ukázat.
       */}
      {(members.length > 0 || isFiltered) && (
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border pt-5">
          {/*
           * Členové sdílené peněženky (NEW-8 S6): jen transakce, které
           * vybraní členové přidali. Jen ve sdílené peněžence.
           */}
          {members.length > 0 && (
            <div
              role="group"
              aria-label="Členové"
              className="flex flex-wrap gap-2"
            >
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
          )}

          {/*
           * Stav výběru vpravo (`ml-auto`); při zalomení na nový řádek
           * zůstane také vpravo. Hláška se čte čtečkou (`aria-live`).
           */}
          <div className="ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
            <p
              aria-live="polite"
              className={cn(TEXT.text, "text-foreground-muted")}
            >
              {isFiltered &&
                `Zobrazeno ${shownCount} z ${totalCount} transakcí`}
            </p>

            {isFiltered && (
              <button
                type="button"
                onClick={onReset}
                className={cn(
                  TEXT.strong,
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-primary transition-colors hover:bg-primary-subtle",
                )}
              >
                <X size={15} aria-hidden="true" />
                Zrušit výběr
              </button>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
