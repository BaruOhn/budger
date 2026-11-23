/**
 * Formátuje číslo jako měnu (CZK).
 * @param options.decimals - Zda zobrazovat haléře (defaultně ne pro čistší UI)
 */
export function formatCurrency(
  value: number,
  options: { decimals?: boolean } = {},
): string {
  return new Intl.NumberFormat("cs-CZ", {
    style: "currency",
    currency: "CZK",
    maximumFractionDigits: options.decimals ? 2 : 0,
    minimumFractionDigits: options.decimals ? 2 : 0,
  }).format(value);
}

/**
 * Vypočítá procentuální podíl a ošetří mezní stavy.
 * $$ \text{result} = \min\left(\text{round}\left(\frac{\text{current}}{\text{target}} \times 100\right), 100\right) $$
 */
export function calculatePercentage(current: number, target: number): number {
  if (target <= 0) return 0;
  const percentage = Math.round((current / target) * 100);
  return Math.max(0, Math.min(percentage, 100));
}

/**
 * Převede první písmeno na velké podle českých pravidel
 * (např. „úterý 3. listopadu“ → „Úterý 3. listopadu“).
 */
export function capitalizeFirstLetter(value: string): string {
  if (!value) {
    return value;
  }

  return value.charAt(0).toLocaleUpperCase("cs-CZ") + value.slice(1);
}
