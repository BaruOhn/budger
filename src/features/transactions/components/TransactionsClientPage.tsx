"use client";

import { useMemo, useState } from "react";

import EmptyState from "@/components/ui/EmptyState";
import type { SearchParamsSnapshot } from "@/components/ui/use-month-navigation";
import { compareCzech } from "@/lib/czech-sort";
import { formatCurrency, formatSignedCurrency } from "@/lib/formatters";
import type { MonthKey } from "@/lib/month-period";
import type { RecordAuthor } from "@/lib/record-author";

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
} from "../filter-transactions";
import { searchTransactionGroups } from "../search-transactions";
import type {
  AddTransactionFormOptions,
  TransactionGroup,
  TransactionItem,
} from "../types";
import EditableTransactionList from "./EditableTransactionList";
import TransactionsChartCard, {
  type ChartCenter,
  type ChartLegendItem,
  type MemberFilterOption,
  type TagFilterOption,
} from "./TransactionsChartCard";
import { useTransactionSearch } from "./TransactionSearch";

interface TransactionsClientPageProps {
  groups: TransactionGroup[];
  formOptions: AddTransactionFormOptions;
  walletId: string;
  // Kategorie z adresy (proklik z Přehledu), podle které se má filtrovat.
  initialCategoryId?: string | null;
  // Graf po měsících potřebuje zobrazený měsíc a měsíce, na které jde přepnout.
  selectedMonth: MonthKey;
  availableMonths: readonly MonthKey[];
  searchParams: SearchParamsSnapshot;
}

function toggle(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}

/**
 * Vykreslí obsah stránky Transakce pod nadpisem: graf kategorií, který
 * zároveň filtruje, a seznam transakcí.
 *
 * Transakce celého měsíce už jsou v prohlížeči, takže filtrování běží
 * okamžitě bez dalších dotazů na server. Výběr štítků zůstává zachovaný
 * i při přepnutí měsíce.
 */
export default function TransactionsClientPage({
  groups,
  formOptions,
  walletId,
  initialCategoryId,
  selectedMonth,
  availableMonths,
  searchParams,
}: TransactionsClientPageProps) {
  // Kategorie z adresy platí, jen když v peněžence existuje; graf přepne na její typ.
  const initialCategory = formOptions.categories.find(
    (category) => category.value === initialCategoryId,
  );

  const [filters, setFilters] = useState<TransactionFilters>(() =>
    initialCategory
      ? { ...EMPTY_FILTERS, categoryIds: [initialCategory.value] }
      : EMPTY_FILTERS,
  );

  // Typ mění jen graf; seznam ukazuje celý měsíc, dokud uživatel nic nevybere.
  const [chartType, setChartType] = useState<ChartType>(
    () => initialCategory?.type ?? "expense",
  );

  const allItems = useMemo(
    () => groups.flatMap((group) => group.items),
    [groups],
  );

  /*
   * Nabízíme štítky, které se v měsíci u typu v grafu vyskytují, a k nim
   * vždy i vybrané, aby šly odebrat i v měsíci bez takových transakcí.
   */
  const tagOptions = useMemo<TagFilterOption[]>(() => {
    const usedTagIds = new Set(
      allItems
        .filter((item) => matchesType(item, chartType))
        .flatMap((item) => item.tagIds),
    );

    // Štítky z `formOptions` už jsou seřazené podle abecedy.
    return formOptions.tags
      .filter(
        (tag) => usedTagIds.has(tag.id) || filters.tagIds.includes(tag.id),
      )
      .map((tag) => ({ id: tag.id, label: tag.label, color: tag.color }));
  }, [allItems, chartType, filters.tagIds, formOptions.tags]);

  /*
   * Autor je jen ve sdílené peněžence, jinak je seznam prázdný a filtr
   * členů se neukáže. Vybraný člen bez transakcí v měsíci musí zůstat
   * v nabídce, aby šel odebrat, proto si autory pamatujeme i z dříve
   * zobrazených měsíců.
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

  // Stav upravujeme při vykreslení, aby nový měsíc nevykreslil filtr bez autorů.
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
          compareCzech(
            a.author.name ?? a.author.email,
            b.author.name ?? b.author.email,
          ),
        ),
    [knownAuthors, monthAuthors, filters.authorIds],
  );

  // Pole Hledat je v hlavičce stránky, hledání se kombinuje s filtrem grafu.
  const { query } = useTransactionSearch();

  const filteredGroups = useMemo(
    () =>
      searchTransactionGroups(filterTransactionGroups(groups, filters), query),
    [groups, filters, query],
  );

  // Spoření přepínač nabídne, jen když jsou v měsíci vklady nebo výběry.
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

    // Vybrané kategorie a cíle patří k předchozímu typu.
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
      <EditableTransactionList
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

      <EditableTransactionList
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
 * Sestaví data grafu: u výdajů a příjmů podle kategorií, u spoření
 * podle cílů. `items` už jsou zúžené štítky a členy.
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
