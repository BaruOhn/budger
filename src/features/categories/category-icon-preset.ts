// src/features/categories/category-icon-preset.ts

import type {
  CategoryType,
} from "./types";

export const CATEGORY_ICON_GROUP_LABELS = {
  money: "Peníze",
  home: "Domov",
  food: "Jídlo",
  transport: "Doprava",
  lifestyle: "Životní styl",
  other: "Ostatní",
} as const;

export type CategoryIconGroup =
  keyof typeof CATEGORY_ICON_GROUP_LABELS;

interface CategoryIconDefinition {
  id: string;
  label: string;
  group: CategoryIconGroup;
  keywords: readonly string[];
}

/*
 * Tento soubor neobsahuje React komponenty.
 * Může být bezpečně importován do server actions a queries.
 */
export const CATEGORY_ICON_PRESET = [
  // Peníze
  {
    id: "salary",
    label: "Výplata",
    group: "money",
    keywords: [
      "výplata",
      "mzda",
      "příjem",
      "bankovka",
      "peníze",
    ],
  },
  {
    id: "business",
    label: "Podnikání",
    group: "money",
    keywords: [
      "podnikání",
      "firma",
      "práce",
      "živnost",
    ],
  },
  {
    id: "investments",
    label: "Investice",
    group: "money",
    keywords: [
      "investice",
      "akcie",
      "burza",
      "výnos",
      "růst",
    ],
  },
  {
    id: "gift",
    label: "Dárky",
    group: "money",
    keywords: [
      "dárek",
      "dárky",
      "dar",
      "oslava",
    ],
  },
  {
    id: "donation",
    label: "Příspěvky",
    group: "money",
    keywords: [
      "příspěvek",
      "dar",
      "pomoc",
      "charita",
    ],
  },
  {
    id: "coins",
    label: "Kapesné a hotovost",
    group: "money",
    keywords: [
      "mince",
      "kapesné",
      "hotovost",
      "peníze",
    ],
  },
  {
    id: "refund",
    label: "Vrácení peněz",
    group: "money",
    keywords: [
      "vráceno",
      "vratka",
      "refundace",
      "reklamace",
    ],
  },
  {
    id: "subscriptions",
    label: "Předplatné",
    group: "money",
    keywords: [
      "předplatné",
      "opakovaná platba",
      "členství",
      "subscription",
    ],
  },

  // Domov
  {
    id: "housing",
    label: "Bydlení",
    group: "home",
    keywords: [
      "bydlení",
      "dům",
      "byt",
      "nájem",
      "hypotéka",
    ],
  },
  {
    id: "utilities",
    label: "Energie a služby",
    group: "home",
    keywords: [
      "energie",
      "elektřina",
      "voda",
      "plyn",
      "služby",
      "účty",
    ],
  },
  {
    id: "insurance",
    label: "Pojištění",
    group: "home",
    keywords: [
      "pojištění",
      "pojistka",
      "ochrana",
      "bezpečí",
    ],
  },

  // Jídlo
  {
    id: "groceries",
    label: "Potraviny",
    group: "food",
    keywords: [
      "potraviny",
      "nákup",
      "jídlo",
      "supermarket",
    ],
  },
  {
    id: "dining",
    label: "Restaurace",
    group: "food",
    keywords: [
      "restaurace",
      "oběd",
      "večeře",
      "jídlo",
      "rozvoz",
    ],
  },

  // Doprava
  {
    id: "transport",
    label: "Doprava",
    group: "transport",
    keywords: [
      "doprava",
      "auto",
      "mhd",
      "vlak",
      "autobus",
      "taxi",
    ],
  },
  {
    id: "travel",
    label: "Cestování",
    group: "transport",
    keywords: [
      "cestování",
      "dovolená",
      "výlet",
      "zahraničí",
    ],
  },

  // Životní styl
  {
    id: "healthcare",
    label: "Zdraví",
    group: "lifestyle",
    keywords: [
      "zdraví",
      "lékař",
      "nemocnice",
      "srdce",
    ],
  },
  {
    id: "sport",
    label: "Sport",
    group: "lifestyle",
    keywords: [
      "sport",
      "fitness",
      "posilovna",
      "cvičení",
    ],
  },
  {
    id: "drugstore",
    label: "Drogerie a lékárna",
    group: "lifestyle",
    keywords: [
      "drogerie",
      "lékárna",
      "léky",
      "hygiena",
      "kosmetika",
    ],
  },
  {
    id: "entertainment",
    label: "Zábava",
    group: "lifestyle",
    keywords: [
      "zábava",
      "kino",
      "film",
      "hudba",
      "vstupenka",
    ],
  },
  {
    id: "clothing",
    label: "Oblečení",
    group: "lifestyle",
    keywords: [
      "oblečení",
      "móda",
      "boty",
      "nákupy",
    ],
  },

  // Ostatní
  {
    id: "other-income",
    label: "Ostatní příjem",
    group: "other",
    keywords: [
      "ostatní",
      "jiný",
      "příjem",
    ],
  },
  {
    id: "other-expense",
    label: "Ostatní výdaj",
    group: "other",
    keywords: [
      "ostatní",
      "jiný",
      "výdaj",
    ],
  },
] as const satisfies readonly CategoryIconDefinition[];

export type CategoryIconId =
  (typeof CATEGORY_ICON_PRESET)[number]["id"];

export type CategoryIconPresetItem =
  (typeof CATEGORY_ICON_PRESET)[number];

const CATEGORY_ICON_BY_ID = new Map<
  CategoryIconId,
  CategoryIconPresetItem
>(
  CATEGORY_ICON_PRESET.map((item) => [
    item.id,
    item,
  ]),
);

export function isCategoryIconId(
  value: string,
): value is CategoryIconId {
  return CATEGORY_ICON_BY_ID.has(
    value as CategoryIconId,
  );
}

export function getDefaultCategoryIconId(
  type: CategoryType,
): CategoryIconId {
  return type === "income"
    ? "other-income"
    : "other-expense";
}

export function getCategoryIconDefinition(
  icon: CategoryIconId,
): CategoryIconPresetItem {
  const definition =
    CATEGORY_ICON_BY_ID.get(icon);

  if (!definition) {
    throw new Error(
      `Neznámá ikona kategorie: ${icon}`,
    );
  }

  return definition;
}

export function parseCategoryIconId(
  value: string,
  type: CategoryType,
): CategoryIconId {
  if (isCategoryIconId(value)) {
    return value;
  }

  return getDefaultCategoryIconId(type);
}