import { CategoriesPageData } from "./types";

export const categoriesData: CategoriesPageData = {
  expense: [
    { id: "1", name: "Potraviny", icon: "food", type: "expense" },
    { id: "2", name: "Bydlení", icon: "housing", type: "expense" },
    { id: "3", name: "Doprava", icon: "transport", type: "expense" },
    { id: "4", name: "Zábava", icon: "activity", type: "expense" },
  ],
  income: [
    { id: "5", name: "Výplata", icon: "wallet", type: "income" },
    { id: "6", name: "Dary", icon: "heart", type: "income" },
    { id: "7", name: "Investice", icon: "trending-up", type: "income" },
  ],
};