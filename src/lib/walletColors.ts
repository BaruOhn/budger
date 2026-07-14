export const WALLET_COLORS = [
  "#6965A8",
  "#77BFA3",
  "#D26075",
  "#769EDB",
  "#FCB965",
  "#A7D977",
  "#FA80A3",
  "#FFAAA5",
] as const;

export const DEFAULT_WALLET_COLOR =
  WALLET_COLORS[0];

const LEGACY_WALLET_COLORS: Record<
  string,
  string
> = {
  "bg-accent": "#77BFA3",
  "bg-emerald-500": "#10B981",
  "bg-blue-500": "#3B82F6",
  "bg-rose-500": "#F43F5E",
  "bg-purple-500": "#8B5CF6",
  "bg-amber-500": "#F59E0B",
};

export function resolveWalletColor(
  color?: string | null,
): string {
  if (!color) {
    return DEFAULT_WALLET_COLOR;
  }

  if (
    color.startsWith("#") ||
    color.startsWith("rgb") ||
    color.startsWith("hsl")
  ) {
    return color;
  }

  return (
    LEGACY_WALLET_COLORS[color] ??
    DEFAULT_WALLET_COLOR
  );
}