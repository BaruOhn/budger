import rawDefaultColors from "@/config/default-colors.json";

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

export const DEFAULT_COLOR_DEFINITIONS = Object.freeze(colorDefinitions);

export const DEFAULT_COLORS = Object.freeze(
  colorDefinitions.map((color) => color.value),
);

export const DEFAULT_COLOR = DEFAULT_COLORS[0];

const DEFAULT_COLOR_MAP = new Map(
  colorDefinitions.map((color) => [color.id, color.value]),
);

export function getDefaultColor(id: string): string {
  const color = DEFAULT_COLOR_MAP.get(id);

  if (!color) {
    throw new Error(`Výchozí barva "${id}" nebyla nalezena.`);
  }

  return color;
}
