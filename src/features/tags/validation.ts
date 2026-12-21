import { ActionError } from "@/lib/action-result";
import { parsePaletteColor } from "@/lib/default-colors";

import { MAX_TAG_NAME_LENGTH } from "./constants";
import type { TagInput } from "./types";

/**
 * Ověří údaje štítku a vrátí je v uložitelné podobě.
 *
 * Server action jde zavolat s libovolnými daty, proto ověřujeme i to,
 * že jde o řetězce.
 *
 * @throws {ActionError} když chybí název, je moc dlouhý, nebo barva není
 *   z palety.
 */
export function parseTagInput(input: unknown): TagInput {
  const data = (input ?? {}) as Record<string, unknown>;
  const name = typeof data.name === "string" ? data.name.trim() : "";

  if (!name) {
    throw new ActionError("Název štítku je povinný.");
  }

  if (name.length > MAX_TAG_NAME_LENGTH) {
    throw new ActionError(
      `Název štítku může mít maximálně ${MAX_TAG_NAME_LENGTH} znaků.`,
    );
  }

  return { name, color: parsePaletteColor(data.color) };
}
