import rawDefaultCategories from "@/config/default-categories.json";
import { getDefaultColor } from "@/lib/default-colors";
import { parseTransactionType } from "@/lib/transaction-type";

import {
  parseCategoryIconId,
  type CategoryIconId,
} from "./category-icon-preset";
import type { TransactionType } from "./types";

/*
 * Chybu v JSON (neznámá ikona, duplicitní název) chceme poznat hned při
 * spuštění aplikace, ne až u prvního uživatele, proto kontrolujeme už
 * při načtení modulu.
 */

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
  type: TransactionType;
  color: string;
}

interface DefaultCategoryDefinition extends DefaultCategory {
  key: string;
}

const definitions = (rawDefaultCategories as RawDefaultCategory[]).map(
  (definition): DefaultCategoryDefinition => {
    const type = parseTransactionType(definition.type);
    const icon = parseCategoryIconId(definition.icon, type);

    // `parseCategoryIconId` neznámou ikonu nahradí, proto porovnáváme.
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

export const DEFAULT_CATEGORIES = Object.freeze(
  definitions.map(({ name, icon, type, color }): DefaultCategory => ({
    name,
    icon,
    type,
    color,
  })),
);
