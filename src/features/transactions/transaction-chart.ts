import { compareCzech } from "@/lib/czech-sort";
import { formatCurrency, formatSignedCurrency } from "@/lib/formatters";
import type { RecordAuthor } from "@/lib/record-author";

import {
  totalsByCategory,
  totalsByGoal,
  type ChartType,
  type TransactionFilters,
} from "./filter-transactions";
import type { TransactionItem, TransactionType } from "./types";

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

interface TransactionChart {
  title: string;
  legend: ChartLegendItem[];
  center: ChartCenter;
}

// Člen sdílené peněženky ve filtru a počet jeho transakcí v měsíci.
export interface MemberFilterOption {
  author: RecordAuthor;
  count: number;
}

const TYPE_LABEL: Record<TransactionType, string> = {
  expense: "Výdaje",
  income: "Příjmy",
};

/**
 * Sestaví data grafu: u výdajů a příjmů podle kategorií, u spoření
 * podle cílů. `items` už jsou zúžené štítky a členy.
 */
export function buildTransactionChart(
  items: TransactionItem[],
  chartType: ChartType,
  filters: Pick<TransactionFilters, "categoryIds" | "goalIds">,
): TransactionChart {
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
        color: goal.color,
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
      color: category.color,
      selected: filters.categoryIds.includes(category.categoryId),
    })),
  };
}

/**
 * Spočítá transakce podle autora. V nesdílené peněžence záznamy autora
 * nemají a výsledek je prázdný.
 */
export function countByAuthor(
  items: readonly TransactionItem[],
): Map<string, MemberFilterOption> {
  const counts = new Map<string, MemberFilterOption>();

  for (const { author } of items) {
    if (!author) {
      continue;
    }

    const entry = counts.get(author.userId);

    if (entry) {
      entry.count += 1;
    } else {
      counts.set(author.userId, { author, count: 1 });
    }
  }

  return counts;
}

/**
 * Vrátí členy pro filtr podle abecedy: autory transakcí měsíce a k nim
 * i vybrané, aby šli odebrat i v měsíci, kde žádnou transakci nemají.
 */
export function buildMemberOptions({
  knownAuthors,
  monthAuthors,
  selectedIds,
}: {
  // Autoři ze všech dosud zobrazených měsíců.
  knownAuthors: ReadonlyMap<string, RecordAuthor>;
  monthAuthors: ReadonlyMap<string, MemberFilterOption>;
  selectedIds: readonly string[];
}): MemberFilterOption[] {
  return [...knownAuthors.values()]
    .filter(
      ({ userId }) => monthAuthors.has(userId) || selectedIds.includes(userId),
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
    );
}
