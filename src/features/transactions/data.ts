import { TransactionsPageData } from "@/features/transactions/types";

export const transactionsPageData: TransactionsPageData = {
  summary: {
    totalIncome: 40000,
    totalExpenses: -16500,
    balance: 23500,
    periodLabel: "Únor 2026",
  },
  groups: [
    {
      id: "2026-02-04",
      dateLabel: "Středa 4. února 2026",
      items: [
        {
          id: "txn-food-1",
          title: "Potraviny",
          amount: -500,
          type: "expense",
          category: "Jídlo",
          icon: "food",
        },
      ],
    },
    {
      id: "2026-02-03",
      dateLabel: "Úterý 3. února 2026",
      items: [
        {
          id: "txn-activity-1",
          title: "Aktivita",
          amount: -500,
          type: "expense",
          category: "Volný čas",
          icon: "activity",
        },
        {
          id: "txn-salary-1",
          title: "Výplata",
          amount: 40000,
          type: "income",
          category: "Příjem",
          icon: "salary",
        },
        {
          id: "txn-rent-1",
          title: "Nájem",
          amount: -16000,
          type: "expense",
          category: "Bydlení",
          icon: "housing",
        },
        {
          id: "txn-activity-2",
          title: "Aktivita",
          amount: -850,
          type: "expense",
          category: "Volný čas",
          icon: "activity",
        },
      ],
    },
  ],
  formOptions: {
    categories: [
      { value: "food", label: "Potraviny" },
      { value: "housing", label: "Bydlení" },
      { value: "transport", label: "Doprava" },
      { value: "salary", label: "Příjem" },
      { value: "activity", label: "Volný čas" },
    ],
    repeats: [
      { value: "none", label: "Neopakovat" },
      { value: "weekly", label: "Každý týden" },
      { value: "monthly", label: "Každý měsíc" },
    ],
    tags: [
      { id: "nezbytne", label: "Nezbytné" },
      { id: "radost", label: "Radost" },
      { id: "prace", label: "Práce" },
    ],
  },
};