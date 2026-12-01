"use client";

import { useMemo, useState } from "react";

import type { SearchParamsSnapshot } from "@/components/ui/useMonthNavigation";
import type { MonthKey } from "@/lib/history/period";

import {
  EMPTY_FILTERS,
  filterTransactionGroups,
  totalsByCategory,
  type TransactionFilters,
} from "../filterTransactions";

import type {
  AddTransactionFormOptions,
  TransactionGroup,
  TransactionType,
} from "../types";

import TransactionsChartCard, {
  type TagFilterOption,
} from "./TransactionsChartCard";
import TransactionsInteractivity from "./TransactionsInteractivity";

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

  const [chartType, setChartType] = useState<TransactionType>(
    () => initialCategory?.type ?? "expense",
  );

  const allItems = useMemo(
    () => groups.flatMap((group) => group.items),
    [groups],
  );

  /*
   * Nabízí se štítky, které se v měsíci vyskytují, a k nim vždy
   * i vybrané (aby šly odebrat i v měsíci bez takových transakcí).
   */
  const tagOptions = useMemo<TagFilterOption[]>(() => {
    const usedTagIds = new Set(allItems.flatMap((item) => item.tagIds));

    return formOptions.tags
      .filter(
        (tag) => usedTagIds.has(tag.id) || filters.tagIds.includes(tag.id),
      )
      .map((tag) => ({ id: tag.id, label: tag.label, color: tag.color }))
      .sort((a, b) => a.label.localeCompare(b.label, "cs"));
  }, [allItems, filters.tagIds, formOptions.tags]);

  const filteredGroups = useMemo(
    () => filterTransactionGroups(groups, filters),
    [groups, filters],
  );

  const shownCount = filteredGroups.reduce(
    (count, group) => count + group.items.length,
    0,
  );

  /*
   * Graf respektuje jen filtr štítků, ne kategorií: ukazuje všechny
   * kategorie (vybrané zvýrazněné), aby šlo klikáním přidávat další.
   */
  const chartItems = useMemo(() => {
    const tagFilteredGroups = filterTransactionGroups(groups, {
      categoryIds: [],
      tagIds: filters.tagIds,
    });

    return totalsByCategory(
      tagFilteredGroups.flatMap((group) => group.items),
      chartType,
    );
  }, [groups, filters.tagIds, chartType]);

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
        type={chartType}
        onTypeChange={(type) => {
          setChartType(type);

          // Vybrané kategorie patří k druhému typu, proto se zruší.
          setFilters((current) => ({ ...current, categoryIds: [] }));
        }}
        items={chartItems}
        tags={tagOptions}
        filters={filters}
        onToggleCategory={(id) =>
          setFilters((current) => ({
            ...current,
            categoryIds: toggle(current.categoryIds, id),
          }))
        }
        onToggleTag={(id) =>
          setFilters((current) => ({
            ...current,
            tagIds: toggle(current.tagIds, id),
          }))
        }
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
          <p className="rounded-3xl bg-surface-subtle px-5 py-10 text-center text-sm font-medium text-foreground-muted">
            Výběru neodpovídá žádná transakce.
          </p>
        }
      />
    </div>
  );
}
