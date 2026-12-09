"use client";

import { useMemo, useState } from "react";

import EmptyState from "@/components/ui/EmptyState";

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

  // Vklady a výběry měsíce pro filtr Spoření (SAV-4).
  const savingsCount = allItems.filter(
    (item) => item.categoryId === null,
  ).length;

  const shownCount = filteredGroups.reduce(
    (count, group) => count + group.items.length,
    0,
  );

  /*
   * Graf respektuje filtr štítků a členů, ne kategorií: ukazuje všechny
   * kategorie (vybrané zvýrazněné), aby šlo klikáním přidávat další.
   */
  const chartItems = useMemo(() => {
    const tagFilteredGroups = filterTransactionGroups(groups, {
      categoryIds: [],
      tagIds: filters.tagIds,
      savings: false,
      authorIds: filters.authorIds,
    });

    return totalsByCategory(
      tagFilteredGroups.flatMap((group) => group.items),
      chartType,
    );
  }, [groups, filters.tagIds, filters.authorIds, chartType]);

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
        savingsCount={savingsCount}
        onToggleSavings={() =>
          setFilters((current) => ({ ...current, savings: !current.savings }))
        }
        members={memberOptions}
        onToggleMember={(id) =>
          setFilters((current) => ({
            ...current,
            authorIds: toggle(current.authorIds, id),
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
