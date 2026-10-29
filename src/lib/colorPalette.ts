import {
  DEFAULT_COLORS,
} from "@/lib/defaultColors";

export function normalizeDefaultColor(
  value: string,
): string | null {
  const normalizedValue = value
    .trim()
    .toLowerCase();

  if (!normalizedValue) {
    return null;
  }

  return (
    DEFAULT_COLORS.find(
      (color) =>
        color.toLowerCase() ===
        normalizedValue,
    ) ?? null
  );
}