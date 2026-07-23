import rawDefaultCategories from "@/config/default-categories.json";

import { getDefaultColor } from "@/lib/defaultColors";

import {
  parseCategoryIconId,
  type CategoryIconId,
} from "./category-icon-preset";

import type { CategoryType } from "./types";

interface RawDefaultCategory {
  key: string;
  name: string;
  icon: string;
  type: string;
  colorId: string;
}

export interface DefaultCategory {
  name: string;
  icon: CategoryIconId;
  type: CategoryType;
  color: string;
}

export interface DefaultCategoryDefinition extends DefaultCategory {
  key: string;
}

function parseDefaultCategoryType(value: string): CategoryType {
  if (value === "income" || value === "expense") {
    return value;
  }

  throw new Error(`Neplatný typ výchozí kategorie "${value}".`);
}

const definitions = (rawDefaultCategories as RawDefaultCategory[]).map(
  (definition): DefaultCategoryDefinition => {
    const type = parseDefaultCategoryType(definition.type);

    const icon = parseCategoryIconId(definition.icon, type);

    /*
     * parseCategoryIconId vrací fallback.
     * Porovnáním ověříme, že hodnota
     * v JSON skutečně představuje platnou ikonu.
     */
    if (icon !== definition.icon) {
      throw new Error(
        `Neplatná ikona "${definition.icon}" u výchozí kategorie "${definition.name}".`,
      );
    }

    return {
      key: definition.key,
      name: definition.name,
      icon,
      type,
      color: getDefaultColor(definition.colorId),
    };
  },
);

const keys = new Set(definitions.map((definition) => definition.key));

const categoryIdentities = new Set(
  definitions.map(
    (definition) =>
      `${definition.type}:${definition.name.toLocaleLowerCase("cs-CZ")}`,
  ),
);

if (keys.size !== definitions.length) {
  throw new Error("Výchozí kategorie obsahují duplicitní klíč.");
}

if (categoryIdentities.size !== definitions.length) {
  throw new Error(
    "Výchozí kategorie obsahují duplicitní název pro stejný typ.",
  );
}

export const DEFAULT_CATEGORY_DEFINITIONS = Object.freeze(definitions);

export const DEFAULT_CATEGORIES = Object.freeze(
  definitions.map(
    (definition): DefaultCategory => ({
      name: definition.name,

      icon: definition.icon,

      type: definition.type,

      color: definition.color,
    }),
  ),
);
