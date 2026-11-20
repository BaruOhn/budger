import rawDefaultColors from "@/config/default-colors.json";

import { ActionError } from "@/lib/action-result";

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
 * Vrátí barvu z palety přesně tak, jak je zapsaná v paletě
 * (bez ohledu na velikost písmen a okolní mezery), jinak `null`.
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
 * Ověří barvu z formuláře (peněženka, kategorie, štítek).
 * Do databáze se smí uložit jen barva z palety.
 */
export function parsePaletteColor(value: unknown): string {
  const color = normalizeDefaultColor(value);

  if (!color) {
    throw new ActionError("Vyberte barvu z nabízené palety.");
  }

  return color;
}

export function getDefaultColor(id: string): string {
  const color = DEFAULT_COLOR_MAP.get(id);

  if (!color) {
    throw new Error(`Výchozí barva "${id}" nebyla nalezena.`);
  }

  return color;
}
