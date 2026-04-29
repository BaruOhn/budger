import { BudgetsPageData, BudgetDetailData } from "./types";

export const budgetsPageData: BudgetsPageData = {
  budgets: [
    {
      id: "budget-1",
      name: "Měsíční provoz",
      spentAmount: 5400,
      totalAmount: 10000,
      note: "Do konce měsíce můžete denně utrácet 230 Kč",
    },
    {
      id: "budget-2",
      name: "Zábava a koníčky",
      spentAmount: 320,
      totalAmount: 1000,
      note: "Zbývá dostatek na víkendový výlet",
    },
  ],
  categories: [
    { id: "food", name: "Potraviny", icon: "food", suggestedAmount: 2500 },
    { id: "housing", name: "Bydlení", icon: "housing" },
    { id: "transport", name: "Doprava", icon: "transport" },
    { id: "shopping", name: "Nákupy", icon: "shopping" },
    { id: "activity", name: "Volný čas", icon: "activity" },
    { id: "other", name: "Ostatní", icon: "other" },
  ],
};

export const budgetDetailData: BudgetDetailData = {
  total: 10000,
  spent: 3500,
  showCategories: true,
  categories: [
    {
      id: "1",
      name: "Restaurace",
      spent: 1200,
      total: 2000,
      status: "safe",
      icon: "food",
    },
    {
      id: "2",
      name: "Supermarkety",
      spent: 3800,
      total: 4000,
      status: "danger",
      icon: "shopping",
    },
    {
      id: "3",
      name: "Kino a kultura",
      spent: 500,
      total: 1000,
      status: "neutral",
      icon: "activity",
    },
  ],
  history: [
    { id: "jan", label: "Leden 2026", spent: 8500, total: 10000 },
    { id: "dec", label: "Prosinec 2025", spent: 11200, total: 10000 },
  ],
};