/**
 * Vrátí poloprůhlednou barvu pro sloupec nebo výseč mimo výběr.
 *
 * Průhlednost připisujeme jako dvě šestnáctkové číslice k zápisu
 * #rrggbb; barvu v jiném zápisu vrátí beze změny.
 *
 * @param alpha Průhlednost, výchozí `66` ≈ 40 %.
 */
export function dimChartColor(
  color: string,
  dimmed: boolean | undefined,
  alpha = "66",
): string {
  return dimmed && /^#[0-9a-f]{6}$/i.test(color) ? `${color}${alpha}` : color;
}
