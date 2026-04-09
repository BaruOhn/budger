import { BudgetDetailData } from "@/types/budgetDetail";

export const budgetDetailData: BudgetDetailData = {
  total: 10000,
  spent: 3500,
  showCategories: true,
  categories: [
    {
      id: "1",
      name: "Kategorie 1",
      spent: 3500,
      total: 4000,
      status: "safe",
      icon: "food",
    },
    {
      id: "2",
      name: "Kategorie 2",
      spent: 3500,
      total: 4000,
      status: "danger",
      icon: "food",
    },
    {
      id: "3",
      name: "Kategorie 3",
      spent: 3500,
      total: 4000,
      status: "neutral",
      icon: "food",
    },
  ],
  history: [
    {
      id: "jan",
      label: "Leden 2026",
      spent: 3500,
      total: 10000,
    },
    {
      id: "dec",
      label: "Prosinec 2025",
      spent: 13500,
      total: 10000,
    },
  ],
};