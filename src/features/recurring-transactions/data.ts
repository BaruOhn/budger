import { RecurringPageData } from "./types";

export const recurringData: RecurringPageData = {
  items: [
    {
      id: "r1",
      label: "Nájemné",
      amount: -15000,
      type: "expense",
      frequency: "monthly",
      categoryId: "housing",
      categoryName: "Bydlení",
      categoryIcon: "housing",
      nextDate: "2026-05-01",
    },
    {
      id: "r2",
      label: "Netflix",
      amount: -350,
      type: "expense",
      frequency: "monthly",
      categoryId: "activity",
      categoryName: "Zábava",
      categoryIcon: "activity",
      nextDate: "2026-05-15",
    },
    {
      id: "r3",
      label: "Výplata",
      amount: 45000,
      type: "income",
      frequency: "monthly",
      categoryId: "salary",
      categoryName: "Příjmy",
      categoryIcon: "wallet",
      nextDate: "2026-05-10",
    },
  ],
};