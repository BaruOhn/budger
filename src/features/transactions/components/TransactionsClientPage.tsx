"use client";

import { useMemo, useState } from "react";

import EmptyState from "@/components/ui/EmptyState";
import type { MonthKey } from "@/lib/month-period";
import type { RecordAuthor } from "@/lib/record-author";
import type { SearchParams } from "@/lib/search-params";

import {
  EMPTY_FILTERS,
  filterTransactionGroups,
  hasActiveFilters,
  matchesType,
  pruneHiddenSelection,
  type ChartType,
  type TransactionFilters,
} from "../filter-transactions";
import { searchTransactionGroups } from "../search-transactions";
import {
  buildMemberOptions,
  buildTransactionChart,
  countByAuthor,
} from "../transaction-chart";
import type { AddTransactionFormOptions, TransactionGroup } from "../types";
import EditableTransactionList from "./EditableTransactionList";
import TransactionsChartCard from "./TransactionsChartCard";
import { useTransactionSearch } from "./TransactionSearch";

interface TransactionsClientPageProps {
  groups: TransactionGroup[];
  formOptions: AddTransactionFormOptions;
  walletId: string;
  // Kategorie z adresy (proklik z Přehledu), podle které filtrujeme.
  initialCategoryId?: string | null;
  // Graf po měsících potřebuje zobrazený měsíc a měsíce, na které jde přepnout.
  selectedMonth: MonthKey;
  availableMonths: readonly MonthKey[];
  searchParams: SearchParams;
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
  /*
   * Kategorie z adresy platí, jen když v peněžence existuje, třeba
   * i archivovaná. Graf přepne na její typ.
   */
  const initialCategory = formOptions.categories.find(
    (category) => category.id === initialCategoryId,
  );

  const [filters, setFilters] = useState<TransactionFilters>(() =>
    initialCategory
      ? { ...EMPTY_FILTERS, categoryIds: [initialCategory.id] }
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
  const tagOptions = useMemo(() => {
    const usedTagIds = new Set(
      allItems
        .filter((item) => matchesType(item, chartType))
        .flatMap((item) => item.tagIds),
    );

    // Štítky z `formOptions` už jsou seřazené podle abecedy.
    return formOptions.tags.filter(
      (tag) => usedTagIds.has(tag.id) || filters.tagIds.includes(tag.id),
    );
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

  const monthAuthors = useMemo(() => countByAuthor(allItems), [allItems]);

  // Stav upravujeme při vykreslení, aby nový měsíc nevykreslil filtr bez autorů.
  if ([...monthAuthors.keys()].some((id) => !knownAuthors.has(id))) {
    const next = new Map(knownAuthors);

    for (const [id, { author }] of monthAuthors) {
      next.set(id, author);
    }

    setKnownAuthors(next);
  }

  const memberOptions = useMemo(
    () =>
      buildMemberOptions({
        knownAuthors,
        monthAuthors,
        selectedIds: filters.authorIds,
      }),
    [knownAuthors, monthAuthors, filters.authorIds],
  );

  // Pole Hledat je v hlavičce stránky, hledání kombinujeme s filtrem grafu.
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
      buildTransactionChart(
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
