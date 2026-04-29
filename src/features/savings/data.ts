import { SavingsPageData } from "./types";

export const savingsPageData: SavingsPageData = {
  goal: {
    id: "ipad",
    name: "iPad Pro",
    currentAmount: 7500,
    targetAmount: 15000,
    icon: "piggy-bank",
  },
  groups: [
    {
      id: "apr-2026",
      monthLabel: "Duben",
      items: [
        { id: "dep-4-1", label: "Pravidelný vklad", amount: 2000 },
        { id: "dep-4-2", label: "Bonus z prodeje", amount: 500 },
      ],
    },
    {
      id: "mar-2026",
      monthLabel: "Březen",
      items: [
        { id: "dep-3-1", label: "Pravidelný vklad", amount: 2000 },
      ],
    },
  ],
};