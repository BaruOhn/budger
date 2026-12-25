import { compareCzech } from "@/lib/czech-sort";

export interface CarryOverSourceBudget {
  id: string;
  name: string;
  totalAmount: number;
  pinned: boolean;
  limits: {
    categoryId: string;
    categoryName: string;
    amount: number;
    archived: boolean;
  }[];
}

export interface BudgetCarryOverItem {
  id: string;
  name: string;
  totalAmount: number;

  // Připnutý zdroj: nový rozpočet připneme, když v měsíci žádný připnutý není.
  pinned: boolean;

  // Rozpočet měl limity kategorií, i když jsou teď všechny archivované.
  hadCategories: boolean;

  // Převádíme jen limity aktivních kategorií.
  categoryLimits: Record<string, number>;

  // Archivované kategorie vynecháme, stránka na ně upozorní.
  skippedCategoryNames: string[];
}

function normalizeName(name: string): string {
  return name.trim().toLocaleLowerCase("cs");
}

/**
 * Vrátí rozpočty minulého měsíce, které jde převést do vybraného měsíce.
 *
 * Za už převedený bereme rozpočet, jehož název ve vybraném měsíci existuje
 * (bez ohledu na velikost písmen), protože vazbu mezi rozpočty databáze
 * neukládá.
 */
export function buildBudgetCarryOver(
  previousBudgets: readonly CarryOverSourceBudget[],
  currentBudgetNames: readonly string[],
): BudgetCarryOverItem[] {
  const currentNames = new Set(currentBudgetNames.map(normalizeName));

  return previousBudgets
    .filter((budget) => !currentNames.has(normalizeName(budget.name)))
    .map((budget) => ({
      id: budget.id,
      name: budget.name,
      totalAmount: budget.totalAmount,
      pinned: budget.pinned,
      hadCategories: budget.limits.length > 0,
      categoryLimits: Object.fromEntries(
        budget.limits
          .filter((limit) => !limit.archived)
          .map((limit) => [limit.categoryId, limit.amount]),
      ),
      skippedCategoryNames: budget.limits
        .filter((limit) => limit.archived)
        .map((limit) => limit.categoryName)
        .sort(compareCzech),
    }));
}

/**
 * Zjistí, jestli jde rozpočet převést. Rozpočet, kterému zbyly jen
 * archivované kategorie, by bez limitů sledoval všechny výdaje měsíce,
 * a byl by tak jiný, než jaký byl.
 */
export function canCarryOverBudget(item: BudgetCarryOverItem): boolean {
  return !item.hadCategories || Object.keys(item.categoryLimits).length > 0;
}
