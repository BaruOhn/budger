import { DashboardData } from "./types";

export const dashboardData: DashboardData = {
  overview: {
    monthLabel: "Duben",
    forecastAmount: -6100,
  },
  income: {
    label: "Příjmy",
    amount: 52350,
    tone: "income",
  },
  expenses: {
    label: "Výdaje",
    amount: -18450,
    tone: "expense",
  },
  insight: {
    title: "Tip od Badgera",
    message:
      "Za kávu v kavárnách jste tento měsíc utratili o 15 % více než obvykle. Zkuste si zítra udělat kávu doma.",
  },
  budget: {
    title: "Měsíční rozpočet",
    currentAmount: 18450,
    targetAmount: 25000,
    note: "Při aktuálním tempu vyčerpáte rozpočet za 6 dní.",
    variant: "budget"
  },
  savings: {
    title: "Cíl: iPad Pro",
    currentAmount: 7500,
    targetAmount: 15000,
    note: "Skvělá práce! Jste v polovině cesty k novému iPadu.",
    variant: "savings"
  },
  categories: [
    { id: "food", name: "Jídlo", spentAmount: 8500, remainingAmount: 1500, progressPercent: 85, status: "warning" },
    { id: "transport", name: "Doprava", spentAmount: 2100, remainingAmount: 900, progressPercent: 70, status: "safe" },
    { id: "housing", name: "Bydlení", spentAmount: 16000, remainingAmount: 0, progressPercent: 100, status: "danger" },
    { id: "fun", name: "Zábava", spentAmount: 450, remainingAmount: 1550, progressPercent: 22, status: "safe" },
  ],
};