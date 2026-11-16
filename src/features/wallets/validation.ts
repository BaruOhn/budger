import { ActionError } from "@/lib/action-result";
import { normalizeDefaultColor } from "@/lib/colorPalette";

/*
 * Validace vstupu peněženky. Soubor neimportuje nic serverového,
 * takže limit délky může použít i formulář v prohlížeči.
 */

export const MAX_WALLET_NAME_LENGTH = 50;

/**
 * Ověří název a barvu peněženky a vrátí je v uložitelné podobě.
 *
 * Hodnoty přicházejí z prohlížeče, a TypeScript typy tam nic
 * nezaručují: server action jde zavolat s libovolnými daty. Proto se
 * kontroluje i to, že jde o řetězce.
 */
export function parseWalletInput(input: { name: unknown; color: unknown }): {
  name: string;
  color: string;
} {
  const name = typeof input.name === "string" ? input.name.trim() : "";

  if (!name) {
    throw new ActionError("Zadejte název peněženky.");
  }

  if (name.length > MAX_WALLET_NAME_LENGTH) {
    throw new ActionError(
      `Název peněženky může mít maximálně ${MAX_WALLET_NAME_LENGTH} znaků.`,
    );
  }

  // Barva se ukládá přesně tak, jak je zapsaná v paletě.
  const color =
    typeof input.color === "string" ? normalizeDefaultColor(input.color) : null;

  if (!color) {
    throw new ActionError("Vyberte barvu z nabízené palety.");
  }

  return { name, color };
}
