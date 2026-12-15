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

/*
 * Typ v přepínači nad grafem (15. 12. 2026): výdaje, příjmy, nebo
 * spoření (vklady a výběry podle cílů). Mění jen graf – seznam ukazuje
 * celý měsíc, dokud uživatel nevybere kategorii, cíl nebo štítek.
 */
export type ChartType = TransactionType | "savings";

export interface TransactionFilters {
  // Kategorie – vybírají se v grafu výdajů nebo příjmů.
  categoryIds: string[];

  // Cíle spoření – vybírají se v grafu Spoření (vklady a výběry kategorii nemají).
  goalIds: string[];

  tagIds: string[];

  /*
   * Členové sdílené peněženky (NEW-8 S6) podle autora záznamu (kdo
   * transakci přidal – úpravy na tom nic nemění). Vlastní skupina:
   * „Olga nebo Marek“ a zároveň kategorie a štítky.
   */
  authorIds: string[];
}

// Patří transakce do grafu daného typu? Vklad a výběr jsou jediné pohyby bez kategorie.
export function matchesType(item: TransactionItem, type: ChartType): boolean {
  return type === "savings" ? item.categoryId === null : item.type === type;
}

export const EMPTY_FILTERS: TransactionFilters = {
  categoryIds: [],
  goalIds: [],
  tagIds: [],
  authorIds: [],
};

export function hasActiveFilters(filters: TransactionFilters): boolean {
  return (
    filters.categoryIds.length > 0 ||
    filters.goalIds.length > 0 ||
    filters.tagIds.length > 0 ||
    filters.authorIds.length > 0
  );
}

export function matchesFilters(
  item: TransactionItem,
  filters: TransactionFilters,
): boolean {
  /*
   * Kategorie a cíle jsou jedna skupina („Jídlo nebo Doprava“, „Auto
   * nebo Dovolená“); vybírají se vždy jen v grafu jednoho typu.
   */
  const hasSelection =
    filters.categoryIds.length > 0 || filters.goalIds.length > 0;

  const matchesCategory =
    !hasSelection ||
    (item.categoryId !== null
      ? filters.categoryIds.includes(item.categoryId)
      : filters.goalIds.includes(item.savingsGoalId));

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

export interface GoalTotal {
  goalId: string;
  goalName: string;
  goalColor: string;

  // Vloženo minus vybráno (záporné, když se víc vybralo).
  net: number;
}

/**
 * Čistý pohyb podle cílů spoření (vklady minus výběry), od největšího
 * v absolutní hodnotě – graf typu Spoření.
 */
export function totalsByGoal(items: TransactionItem[]): GoalTotal[] {
  const totals = new Map<string, GoalTotal>();

  for (const item of items) {
    if (item.categoryId !== null) {
      continue;
    }

    const amount =
      item.type === "deposit"
        ? Math.abs(item.rawAmount)
        : -Math.abs(item.rawAmount);

    const existing = totals.get(item.savingsGoalId);

    if (existing) {
      existing.net += amount;
    } else {
      totals.set(item.savingsGoalId, {
        goalId: item.savingsGoalId,
        goalName: item.savingsGoalName,
        goalColor: item.savingsGoalColor,
        net: amount,
      });
    }
  }

  return Array.from(totals.values()).sort(
    (a, b) => Math.abs(b.net) - Math.abs(a.net),
  );
}

/**
 * Zruší výběr kategorií a cílů, které po zúžení štítky nebo členy
 * nemají v měsíci žádnou transakci – zmizely by z legendy, ale zůstaly
 * vybrané (a v grafu po měsících) a nešly by odkliknout.
 */
export function pruneHiddenSelection(
  items: TransactionItem[],
  filters: TransactionFilters,
): TransactionFilters {
  const visible = items.filter((item) =>
    matchesFilters(item, { ...filters, categoryIds: [], goalIds: [] }),
  );

  const categoryIds = new Set(visible.map((item) => item.categoryId));
  const goalIds = new Set(
    visible.flatMap((item) =>
      item.categoryId === null ? [item.savingsGoalId] : [],
    ),
  );

  return {
    ...filters,
    categoryIds: filters.categoryIds.filter((id) => categoryIds.has(id)),
    goalIds: filters.goalIds.filter((id) => goalIds.has(id)),
  };
}
