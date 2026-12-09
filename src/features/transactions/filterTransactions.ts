import type { CategoryIconId } from "@/features/categories/category-icon-preset";

import type {
  TransactionGroup,
  TransactionItem,
  TransactionType,
} from "./types";

/*
 * Filtrování transakcí na stránce Transakce.
 *
 * Pravidla kombinace:
 * - uvnitř jedné skupiny platí „nebo“ (Jídlo nebo Doprava),
 * - mezi skupinami platí „a zároveň“ (kategorie a zároveň štítek),
 * - prázdná skupina nefiltruje nic.
 */

export interface TransactionFilters {
  categoryIds: string[];
  tagIds: string[];

  /*
   * Vklady a výběry ze spoření (SAV-4). Patří do stejné skupiny jako
   * kategorie – „Jídlo nebo Spoření“ – protože kategorii nemají.
   */
  savings: boolean;

  /*
   * Členové sdílené peněženky (NEW-8 S6) podle autora záznamu (kdo
   * transakci přidal – úpravy na tom nic nemění). Vlastní skupina:
   * „Olga nebo Marek“ a zároveň kategorie a štítky.
   */
  authorIds: string[];
}

export const EMPTY_FILTERS: TransactionFilters = {
  categoryIds: [],
  tagIds: [],
  savings: false,
  authorIds: [],
};

export function hasActiveFilters(filters: TransactionFilters): boolean {
  return (
    filters.categoryIds.length > 0 ||
    filters.tagIds.length > 0 ||
    filters.savings ||
    filters.authorIds.length > 0
  );
}

export function matchesFilters(
  item: TransactionItem,
  filters: TransactionFilters,
): boolean {
  /*
   * Vklad a výběr ze spoření kategorii nemají: filtr kategorie je
   * skryje, filtr Spoření naopak ukáže jen je.
   */
  const matchesCategory =
    (filters.categoryIds.length === 0 && !filters.savings) ||
    (item.categoryId !== null &&
      filters.categoryIds.includes(item.categoryId)) ||
    (filters.savings && item.categoryId === null);

  const matchesTag =
    filters.tagIds.length === 0 ||
    item.tagIds.some((tagId) => filters.tagIds.includes(tagId));

  // Záznam bez autora (autor smazal účet) do výběru člena nepatří.
  const matchesAuthor =
    filters.authorIds.length === 0 ||
    (item.author !== null && filters.authorIds.includes(item.author.userId));

  return matchesCategory && matchesTag && matchesAuthor;
}

/**
 * Vyfiltruje transakce a vynechá dny, ve kterých nic nezbylo.
 */
export function filterTransactionGroups(
  groups: TransactionGroup[],
  filters: TransactionFilters,
): TransactionGroup[] {
  if (!hasActiveFilters(filters)) {
    return groups;
  }

  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => matchesFilters(item, filters)),
    }))
    .filter((group) => group.items.length > 0);
}

export interface CategoryTotal {
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  categoryIcon: CategoryIconId;
  amount: number;
}

/**
 * Součty podle kategorií pro jeden typ transakcí, od největšího.
 */
export function totalsByCategory(
  items: TransactionItem[],
  type: TransactionType,
): CategoryTotal[] {
  const totals = new Map<string, CategoryTotal>();

  for (const item of items) {
    if (item.type !== type) {
      continue;
    }

    const amount = Math.abs(item.rawAmount);

    const existing = totals.get(item.categoryId);

    if (existing) {
      existing.amount += amount;
    } else {
      totals.set(item.categoryId, {
        categoryId: item.categoryId,
        categoryName: item.category,
        categoryColor: item.categoryColor,
        categoryIcon: item.icon,
        amount,
      });
    }
  }

  return Array.from(totals.values()).sort((a, b) => b.amount - a.amount);
}
