// src/features/categories/default-categories.ts

import type {
  CategoryIconId,
} from "./category-icon-preset";

import type {
  CategoryType,
} from "./types";

interface DefaultCategory {
  name: string;
  icon: CategoryIconId;
  type: CategoryType;
  color: string;
}

export const DEFAULT_CATEGORIES = [
  // Příjmy
  {
    name: "Výplata",
    icon: "salary",
    type: "income",
    color: "#A7D977",
  },
  {
    name: "Podnikání",
    icon: "business",
    type: "income",
    color: "#77BFA3",
  },
  {
    name: "Investice",
    icon: "investments",
    type: "income",
    color: "#769EDB",
  },
  {
    name: "Dárky",
    icon: "gift",
    type: "income",
    color: "#FA80A3",
  },
  {
    name: "Příspěvky",
    icon: "donation",
    type: "income",
    color: "#84DCC6",
  },
  {
    name: "Kapesné",
    icon: "coins",
    type: "income",
    color: "#FCB965",
  },
  {
    name: "Vráceno",
    icon: "refund",
    type: "income",
    color: "#C0BDEB",
  },
  {
    name: "Ostatní příjmy",
    icon: "other-income",
    type: "income",
    color: "#ACB4C9",
  },

  // Výdaje
  {
    name: "Bydlení",
    icon: "housing",
    type: "expense",
    color: "#769EDB",
  },
  {
    name: "Energie a služby",
    icon: "utilities",
    type: "expense",
    color: "#FCB965",
  },
  {
    name: "Potraviny",
    icon: "groceries",
    type: "expense",
    color: "#FF686B",
  },
  {
    name: "Restaurace",
    icon: "dining",
    type: "expense",
    color: "#FF8B94",
  },
  {
    name: "Doprava",
    icon: "transport",
    type: "expense",
    color: "#6965A8",
  },
  {
    name: "Zdraví",
    icon: "healthcare",
    type: "expense",
    color: "#77BFA3",
  },
  {
    name: "Sport",
    icon: "sport",
    type: "expense",
    color: "#A7D977",
  },
  {
    name: "Drogerie",
    icon: "drugstore",
    type: "expense",
    color: "#84DCC6",
  },
  {
    name: "Zábava",
    icon: "entertainment",
    type: "expense",
    color: "#8D88C9",
  },
  {
    name: "Oblečení",
    icon: "clothing",
    type: "expense",
    color: "#FA80A3",
  },
  {
    name: "Cestování",
    icon: "travel",
    type: "expense",
    color: "#769EDB",
  },
  {
    name: "Pojištění",
    icon: "insurance",
    type: "expense",
    color: "#6965A8",
  },
  {
    name: "Dárky",
    icon: "gift",
    type: "expense",
    color: "#D26075",
  },
  {
    name: "Předplatné",
    icon: "subscriptions",
    type: "expense",
    color: "#C0BDEB",
  },
  {
    name: "Ostatní výdaje",
    icon: "other-expense",
    type: "expense",
    color: "#ACB4C9",
  },
] as const satisfies readonly DefaultCategory[];