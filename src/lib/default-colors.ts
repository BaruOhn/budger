import rawDefaultColors from "@/config/default-colors.json";
import { ActionError } from "@/lib/action-result";

/*
 * Paletu ověřujeme už při načtení modulu, aby se chyba
 * v `config/default-colors.json` projevila hned při startu aplikace,
 * ne až při ukládání barvy.
 */

interface DefaultColorDefinition {
  id: string;
  value: `#${string}`;
}

const colorDefinitions = rawDefaultColors as DefaultColorDefinition[];

if (colorDefinitions.length !== 16) {
  throw new Error(
    `Výchozí paleta musí obsahovat přesně 16 barev, ale obsahuje ${colorDefinitions.length}.`,
  );
}

const colorIds = new Set(colorDefinitions.map((color) => color.id));

const colorValues = new Set(
  colorDefinitions.map((color) => color.value.toLowerCase()),
);

if (
  colorIds.size !== colorDefinitions.length ||
  colorValues.size !== colorDefinitions.length
) {
  throw new Error(
    "Výchozí paleta obsahuje duplicitní identifikátor nebo barvu.",
  );
}

export const DEFAULT_COLORS = Object.freeze(
  colorDefinitions.map((color) => color.value),
);

export const DEFAULT_COLOR = DEFAULT_COLORS[0];

const DEFAULT_COLOR_MAP = new Map(
  colorDefinitions.map((color) => [color.id, color.value]),
);

/**
 * Vrátí barvu z palety v jejím původním zápisu; velikost písmen a mezery
 * na okrajích nehrají roli.
 *
 * @returns `null`, pokud barva v paletě není.
 */
export function normalizeDefaultColor(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalizedValue = value.trim().toLowerCase();

  return (
    DEFAULT_COLORS.find((color) => color.toLowerCase() === normalizedValue) ??
    null
  );
}

/**
 * Ověří barvu z formuláře a vrátí ji v zápisu palety.
 *
 * Ukládáme jen barvy z palety, aby v aplikaci ladily a každá měla český
 * název.
 *
 * @throws {ActionError} Barva v paletě není.
 */
export function parsePaletteColor(value: unknown): string {
  const color = normalizeDefaultColor(value);

  if (!color) {
    throw new ActionError("Vyber barvu z nabízené palety.");
  }

  return color;
}

/** Vrátí barvu palety podle identifikátoru, např. `"violet"`. */
export function getDefaultColor(id: string): string {
  const color = DEFAULT_COLOR_MAP.get(id);

  if (!color) {
    throw new Error(`Výchozí barva "${id}" nebyla nalezena.`);
  }

  return color;
}
