import { ActionError } from "@/lib/action-result";
import { parsePaletteColor } from "@/lib/default-colors";
import { parseTransactionType } from "@/lib/transaction-type";

import { isCategoryIconId } from "./category-icon-preset";
import { MAX_CATEGORY_NAME_LENGTH } from "./constants";
import type { CategoryInput } from "./types";

/**
 * Ověří údaje kategorie a vrátí je v uložitelné podobě.
 *
 * Server action jde zavolat s libovolnými daty, proto ověřujeme i to,
 * že jde o řetězce.
 *
 * @throws {ActionError} když chybí název, je moc dlouhý, nebo typ, ikona
 *   či barva nejsou platné.
 */
export function parseCategoryInput(input: unknown): CategoryInput {
  const data = (input ?? {}) as Record<string, unknown>;
  const name = typeof data.name === "string" ? data.name.trim() : "";

  if (!name) {
    throw new ActionError("Název kategorie je povinný.");
  }

  if (name.length > MAX_CATEGORY_NAME_LENGTH) {
    throw new ActionError(
      `Název kategorie může mít maximálně ${MAX_CATEGORY_NAME_LENGTH} znaků.`,
    );
  }

  if (typeof data.icon !== "string" || !isCategoryIconId(data.icon)) {
    throw new ActionError("Neplatná ikona kategorie.");
  }

  return {
    name,
    type: parseTransactionType(data.type),
    icon: data.icon,
    color: parsePaletteColor(data.color),
  };
}
