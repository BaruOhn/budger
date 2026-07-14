// src/lib/charts/chart-color-tokens.ts

export const CHART_COLOR_TOKENS = {
  surface: "var(--surface)",
  surfaceActive:
    "var(--surface-active)",

  foreground:
    "var(--foreground)",
  foregroundMuted:
    "var(--foreground-muted)",

  border: "var(--border)",

  primary: "var(--primary)",
  info: "var(--info)",
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--danger)",

  data: [
    "var(--data-1)",
    "var(--data-2)",
    "var(--data-3)",
    "var(--data-4)",
    "var(--data-5)",
    "var(--data-6)",
  ],
} as const;