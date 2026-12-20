/*
 * Převod rozpočtu z minulého měsíce (NEW-5, rozhodnutí 21): rozpočty
 * předchozího měsíce, které ve vybraném měsíci ještě nejsou, se
 * nabídnou k převodu. „Převést“ otevře předvyplněný formulář nového
 * rozpočtu; čerpání začíná od nuly.
 */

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

  // Připnutý zdroj: nový rozpočet se připne, když v měsíci žádný není.
  pinned: boolean;

  // Rozpočet měl limity kategorií (i když jsou teď všechny archivované).
  hadCategories: boolean;

  // Limity jen aktivních kategorií – ty se předvyplní.
  categoryLimits: Record<string, number>;

  // Archivované kategorie se nepřevedou, formulář na ně upozorní.
  skippedCategoryNames: string[];
}

function normalizeName(name: string): string {
  return name.trim().toLocaleLowerCase("cs");
}

/**
 * Rozpočty minulého měsíce k převodu. Za už převedený se považuje
 * rozpočet, jehož název ve vybraném měsíci existuje (bez ohledu na
 * velikost písmen) – vazbu mezi rozpočty databáze neukládá.
 */
export function buildBudgetCarryOver(
  previousBudgets: readonly CarryOverSourceBudget[],
  currentBudgetNames: readonly string[],
): BudgetCarryOverItem[] {
  const currentNames = new Set(currentBudgetNames.map(normalizeName));

  return previousBudgets
    .filter((budget) => !currentNames.has(normalizeName(budget.name)))
    .map((budget) => {
      const activeLimits = budget.limits.filter((limit) => !limit.archived);

      return {
        id: budget.id,
        name: budget.name,
        totalAmount: budget.totalAmount,
        pinned: budget.pinned,
        hadCategories: budget.limits.length > 0,
        categoryLimits: Object.fromEntries(
          activeLimits.map((limit) => [limit.categoryId, limit.amount]),
        ),
        skippedCategoryNames: budget.limits
          .filter((limit) => limit.archived)
          .map((limit) => limit.categoryName)
          .sort((a, b) => a.localeCompare(b, "cs")),
      };
    });
}
