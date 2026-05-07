export interface ChartSegment {
  value: number;
  color: string;
}

/**
 * Normalizuje data pro donut grafy tak, aby součet byl vždy 100 %.
 */
export function normalizeSegments(segments: ChartSegment[]): ChartSegment[] {
  const safeSegments = segments.map((s) => ({ ...s, value: Math.max(0, s.value) }));
  const total = safeSegments.reduce((sum, s) => sum + s.value, 0);

  if (total <= 0) {
    // Fallback na neutrální barvu, pokud nejsou data
    return [{ value: 100, color: "var(--color-secondary)" }];
  }

  return safeSegments.map((s) => ({
    ...s,
    value: (s.value / total) * 100,
  }));
}

/**
 * Generuje CSS conic-gradient pro donut/pie grafy.
 */
export function buildConicGradient(segments: ChartSegment[]): string {
  let currentStart = 0;
  const stops = segments.map((s) => {
    const start = currentStart;
    const end = currentStart + s.value;
    currentStart = end;
    return `${s.color} ${start}% ${end}%`;
  });

  return `conic-gradient(${stops.join(", ")})`;
}