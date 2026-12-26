import { parsePaletteColor } from "@/lib/default-colors";
import { parseRecordName } from "@/lib/record-name";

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
  return {
    name: parseRecordName(data.name, "štítku"),
    color: parsePaletteColor(data.color),
  };
}
