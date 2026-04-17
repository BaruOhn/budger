import { SavingsPageData } from "@/types/savings";

export const savingsPageData: SavingsPageData = {
  goal: {
    id: "ipad",
    name: "iPad",
    currentAmount: 5000,
    targetAmount: 10000,
    icon: "piggy-bank",
  },
  groups: [
    {
      id: "unor-2026",
      monthLabel: "Únor",
      items: [
        {
          id: "deposit-feb-1",
          label: "Vklad",
          amount: 500,
        },
      ],
    },
    {
      id: "leden-2026",
      monthLabel: "Leden",
      items: [
        {
          id: "deposit-jan-1",
          label: "Vklad",
          amount: 500,
        },
        {
          id: "deposit-jan-2",
          label: "Vklad",
          amount: 500,
        },
      ],
    },
  ],
};