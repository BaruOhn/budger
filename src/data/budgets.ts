import { BudgetsPageData } from "@/types/budgets";

export const budgetsPageData: BudgetsPageData = {
  budgets: [
    {
      id: "budget-1",
      name: "Rozpočet 1",
      spentAmount: 5400,
      totalAmount: 10000,
      note: "Do konce měsíce můžete denně utrácet 230 Kč",
    },
    {
      id: "budget-2",
      name: "Rozpočet 2",
      spentAmount: 320,
      totalAmount: 1000,
      note: "Do konce měsíce můžete denně utrácet 45 Kč",
    },
  ],
  categories: [
    {
      id: "food",
      name: "Kategorie 1",
      icon: "food",
      suggestedAmount: 2500,
    },
    {
      id: "housing",
      name: "Kategorie 2",
      icon: "housing",
    },
    {
      id: "transport",
      name: "Kategorie 3",
      icon: "transport",
    },
    {
      id: "shopping",
      name: "Kategorie 4",
      icon: "shopping",
    },
    {
      id: "activity",
      name: "Kategorie 5",
      icon: "activity",
    },
    {
      id: "other",
      name: "Kategorie 6",
      icon: "other",
    },
  ],
};