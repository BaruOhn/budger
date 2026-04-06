import { DashboardData } from "@/types/dashboard";

export const dashboardData: DashboardData = {
  overview: {
    monthLabel: "Únor",
    forecastAmount: -6100,
  },
  income: {
    label: "Příjmy",
    amount: 5350,
    tone: "income",
  },
  expenses: {
    label: "Výdaje",
    amount: -11450,
    tone: "expense",
  },
  insight: {
    title: "Tip od Budgera",
    message:
      "Za kávu jste v posledním měsíci utratili 450 Kč. To dá ročně 5 400 Kč.",
  },
  budget: {
    title: "Rozpočet",
    currentAmount: 5400,
    targetAmount: 10000,
    note: "Do konce měsíce můžete denně utrácet 250 Kč.",
  },
  savings: {
    title: "Spoření",
    currentAmount: 5400,
    targetAmount: 10000,
    note: "Jen tak dál! Tímto tempem dosáhnete cíle 12. června.",
  },
  categories: [
    {
      id: "food",
      name: "Jídlo",
      spentAmount: 3500,
      remainingAmount: 500,
      progressPercent: 45,
      status: "safe",
    },
    {
      id: "transport",
      name: "Doprava",
      spentAmount: 3500,
      remainingAmount: 500,
      progressPercent: 45,
      status: "danger",
    },
    {
      id: "housing",
      name: "Domácnost",
      spentAmount: 3500,
      remainingAmount: 500,
      progressPercent: 45,
      status: "neutral",
    },
    {
      id: "fun",
      name: "Zábava",
      spentAmount: 3500,
      remainingAmount: 500,
      progressPercent: 45,
      status: "danger",
    },
  ],
};