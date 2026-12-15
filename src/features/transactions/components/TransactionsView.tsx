"use client";

import { useMemo, useState } from "react";

import EmptyState from "@/components/ui/EmptyState";

import type { SearchParamsSnapshot } from "@/components/ui/useMonthNavigation";
import type { MonthKey } from "@/lib/history/period";

import {
  EMPTY_FILTERS,
  filterTransactionGroups,
  hasActiveFilters,
  matchesType,
  pruneHiddenSelection,
  totalsByCategory,
  totalsByGoal,
  type ChartType,
  type TransactionFilters,
} from "../filterTransactions";

import type {
  AddTransactionFormOptions,
  TransactionGroup,
  TransactionItem,
} from "../types";

import { formatCurrency, formatSignedCurrency } from "@/lib/formatters";

import TransactionsChartCard, {
  type ChartCenter,
  type ChartLegendItem,
  type MemberFilterOption,
  type TagFilterOption,
} from "./TransactionsChartCard";
import type { RecordAuthor } from "@/lib/recordAuthor";
import TransactionsInteractivity from "./TransactionsInteractivity";
import { useTransactionSearch } from "./TransactionSearch";
import { searchTransactionGroups } from "../searchTransactions";

interface TransactionsViewProps {
  groups: TransactionGroup[];
  formOptions: AddTransactionFormOptions;
  walletId: string;

  // Kategorie z adresy (proklik z Přehledu), podle které se má filtrovat.
  initialCategoryId?: string | null;

  // Zobrazený měsíc a měsíce, na které jde přepnout (graf po měsících).
  selectedMonth: MonthKey;
  availableMonths: readonly MonthKey[];
  searchParams: SearchParamsSnapshot;
}

function toggle(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}

/**
 * Obsah stránky Transakce pod nadpisem: graf kategorií (zároveň filtr)
 * a seznam transakcí.
 *
 * Transakce celého měsíce už jsou v prohlížeči, takže filtrování
 * běží okamžitě bez dalších dotazů na server. Výběr štítků zůstává
 * zachovaný i při přepnutí měsíce.
 */
export default function TransactionsView({
  groups,
  formOptions,
  walletId,
  initialCategoryId,
  selectedMonth,
  availableMonths,
  searchParams,
}: TransactionsViewProps) {
  /*
   * Kategorie z adresy se použije, jen když v peněžence existuje;
   * graf se přepne na její typ (výdaje / příjmy).
   */
  const initialCategory = formOptions.categories.find(
    (category) => category.value === initialCategoryId,
  );

  const [filters, setFilters] = useState<TransactionFilters>(() =>
    initialCategory
      ? { ...EMPTY_FILTERS, categoryIds: [initialCategory.value] }
      : EMPTY_FILTERS,
  );

  // Typ grafu – mění jen graf, ne seznam (vrácено 15. 12. 2026).
  const [chartType, setChartType] = useState<ChartType>(
    () => initialCategory?.type ?? "expense",
  );

  const allItems = useMemo(
    () => groups.flatMap((group) => group.items),
    [groups],
  );

  /*
   * Nabízí se štítky, které se v měsíci u typu v grafu vyskytují
   * (u spoření žádné – vklady a výběry štítky nemají), a k nim vždy
   * i vybrané (aby šly odebrat i v měsíci bez takových transakcí).
   */
  const tagOptions = useMemo<TagFilterOption[]>(() => {
    const usedTagIds = new Set(
      allItems
        .filter((item) => matchesType(item, chartType))
        .flatMap((item) => item.tagIds),
    );

    return formOptions.tags
      .filter(
        (tag) => usedTagIds.has(tag.id) || filters.tagIds.includes(tag.id),
      )
      .map((tag) => ({ id: tag.id, label: tag.label, color: tag.color }))
      .sort((a, b) => a.label.localeCompare(b.label, "cs"));
  }, [allItems, chartType, filters.tagIds, formOptions.tags]);

  /*
   * Členové sdílené peněženky pro filtr (NEW-8 S6): autoři transakcí
   * měsíce s počtem. Autor je jen ve sdílené peněžence, jinak je seznam
   * prázdný a řádek Členové se neukáže. Vybraný člen bez transakcí
   * v měsíci zůstává v nabídce (aby šel odebrat), proto se autoři
   * pamatují i z dříve zobrazených měsíců.
   */
  const [knownAuthors, setKnownAuthors] = useState<
    ReadonlyMap<string, RecordAuthor>
  >(() => new Map());

  const monthAuthors = useMemo(() => {
    const counts = new Map<string, { author: RecordAuthor; count: number }>();

    for (const item of allItems) {
      if (!item.author) {
        continue;
      }

      const entry = counts.get(item.author.userId);

      if (entry) {
        entry.count += 1;
      } else {
        counts.set(item.author.userId, { author: item.author, count: 1 });
      }
    }

    return counts;
  }, [allItems]);

  // Zapamatuje si autory nového měsíce (úprava stavu při vykreslení).
  if ([...monthAuthors.keys()].some((id) => !knownAuthors.has(id))) {
    const next = new Map(knownAuthors);

    for (const [id, { author }] of monthAuthors) {
      next.set(id, author);
    }

    setKnownAuthors(next);
  }

  const memberOptions = useMemo<MemberFilterOption[]>(
    () =>
      [...knownAuthors.values()]
        .filter(
          (author) =>
            monthAuthors.has(author.userId) ||
            filters.authorIds.includes(author.userId),
        )
        .map((author) => ({
          author,
          count: monthAuthors.get(author.userId)?.count ?? 0,
        }))
        .sort((a, b) =>
          (a.author.name ?? a.author.email ?? "").localeCompare(
            b.author.name ?? b.author.email ?? "",
            "cs",
          ),
        ),
    [knownAuthors, monthAuthors, filters.authorIds],
  );

  // Text z pole Hledat v hlavičce (UX2-2), kombinuje se s filtrem grafu.
  const { query } = useTransactionSearch();

  const filteredGroups = useMemo(
    () =>
      searchTransactionGroups(filterTransactionGroups(groups, filters), query),
    [groups, filters, query],
  );

  // Vklady a výběry v měsíci – jen pak přepínač nabídne Spoření (SAV-4).
  const hasSavings = allItems.some((item) => item.categoryId === null);

  const shownCount = filteredGroups.reduce(
    (count, group) => count + group.items.length,
    0,
  );

  /*
   * Graf respektuje štítky a členy, ne výběr kategorií či cílů:
   * ukazuje všechny (vybrané zvýrazněné), aby šlo klikáním přidávat
   * další.
   */
  const chart = useMemo(
    () =>
      buildChart(
        filterTransactionGroups(groups, {
          ...EMPTY_FILTERS,
          tagIds: filters.tagIds,
          authorIds: filters.authorIds,
        }).flatMap((group) => group.items),
        chartType,
        filters,
      ),
    [groups, chartType, filters],
  );

  const changeType = (type: ChartType) => {
    setChartType(type);

    // Vybrané kategorie a cíle patří k předchozímu typu, proto se zruší.
    setFilters((current) => ({ ...current, categoryIds: [], goalIds: [] }));
  };

  const handleLegendClick = (id: string) => {
    if (chartType === "savings") {
      setFilters((current) => ({
        ...current,
        goalIds: toggle(current.goalIds, id),
      }));
    } else {
      setFilters((current) => ({
        ...current,
        categoryIds: toggle(current.categoryIds, id),
      }));
    }
  };

  if (allItems.length === 0) {
    return (
      <TransactionsInteractivity
        groups={groups}
        formOptions={formOptions}
        walletId={walletId}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <TransactionsChartCard
        walletId={walletId}
        filters={filters}
        chartType={chartType}
        onTypeChange={changeType}
        hasSavings={hasSavings}
        title={chart.title}
        legend={chart.legend}
        center={chart.center}
        hasSelection={
          filters.categoryIds.length > 0 || filters.goalIds.length > 0
        }
        onLegendClick={handleLegendClick}
        tags={tagOptions}
        /*
         * Štítek nebo člen může zúžit legendu – vybraná kategorie či cíl,
         * který z ní zmizí, se zároveň odznačí.
         */
        onToggleTag={(id) =>
          setFilters((current) =>
            pruneHiddenSelection(allItems, {
              ...current,
              tagIds: toggle(current.tagIds, id),
            }),
          )
        }
        members={memberOptions}
        onToggleMember={(id) =>
          setFilters((current) =>
            pruneHiddenSelection(allItems, {
              ...current,
              authorIds: toggle(current.authorIds, id),
            }),
          )
        }
        isFiltered={hasActiveFilters(filters)}
        onReset={() => setFilters(EMPTY_FILTERS)}
        shownCount={shownCount}
        totalCount={allItems.length}
        selectedMonth={selectedMonth}
        availableMonths={availableMonths}
        searchParams={searchParams}
      />

      <TransactionsInteractivity
        groups={filteredGroups}
        formOptions={formOptions}
        walletId={walletId}
        emptyState={
          <EmptyState
            description={
              query.trim()
                ? `Hledání „${query.trim()}“ neodpovídá žádná transakce v tomto měsíci.`
                : "Výběru neodpovídá žádná transakce."
            }
          />
        }
      />
    </div>
  );
}

interface ChartModel {
  title: string;
  legend: ChartLegendItem[];
  center: ChartCenter;
}

const TYPE_LABEL: Record<ChartType, string> = {
  expense: "Výdaje",
  income: "Příjmy",
  savings: "Spoření",
};

/**
 * Data grafu podle typu (15. 12. 2026): u výdajů a příjmů podle
 * kategorií, u spoření podle cílů. `items` už jsou zúžené štítky
 * a členy.
 */
function buildChart(
  items: TransactionItem[],
  chartType: ChartType,
  filters: TransactionFilters,
): ChartModel {
  if (chartType === "savings") {
    const goals = totalsByGoal(items);
    const net = goals.reduce((sum, goal) => sum + goal.net, 0);
    const selected = goals.filter((goal) =>
      filters.goalIds.includes(goal.goalId),
    );

    return {
      title: "Podle cílů",
      center:
        selected.length > 0
          ? {
              label: "Vybráno",
              value: formatSignedCurrency(
                selected.reduce((sum, goal) => sum + goal.net, 0),
              ),
              caption: `z ${formatSignedCurrency(net)}`,
            }
          : { label: "Odloženo", value: formatSignedCurrency(net) },
      legend: goals.map((goal) => ({
        id: goal.goalId,
        label: goal.goalName,
        value: Math.abs(goal.net),
        amountLabel: formatSignedCurrency(goal.net),
        color: goal.goalColor,
        selected: filters.goalIds.includes(goal.goalId),
      })),
    };
  }

  const categories = totalsByCategory(items, chartType);
  const total = categories.reduce((sum, category) => sum + category.amount, 0);
  const selectedTotal = categories
    .filter((category) => filters.categoryIds.includes(category.categoryId))
    .reduce((sum, category) => sum + category.amount, 0);

  return {
    title: "Podle kategorií",
    center:
      filters.categoryIds.length > 0
        ? {
            label: "Vybráno",
            value: formatCurrency(selectedTotal),
            caption: `z ${formatCurrency(total)}`,
          }
        : { label: TYPE_LABEL[chartType], value: formatCurrency(total) },
    legend: categories.map((category) => ({
      id: category.categoryId,
      label: category.categoryName,
      value: category.amount,
      amountLabel: formatCurrency(category.amount),
      color: category.categoryColor,
      selected: filters.categoryIds.includes(category.categoryId),
    })),
  };
}
