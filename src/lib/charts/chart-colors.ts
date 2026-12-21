/**
 * Vrátí poloprůhlednou barvu pro sloupce mimo vybraný měsíc.
 *
 * Průhlednost se připisuje jako dvě číslice k zápisu #rrggbb; barvu
 * v jiném zápisu vrátí beze změny.
 */
export function dimChartColor(color: string, dimmed: boolean): string {
  return dimmed && /^#[0-9a-f]{6}$/i.test(color) ? `${color}66` : color;
}
