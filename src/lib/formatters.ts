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
 * Měna s haléři jen tam, kde částka nějaké má
 * (aby se „0,50 Kč“ neukázalo jako „1 Kč“).
 */
export function formatExactCurrency(value: number): string {
  return formatCurrency(value, { decimals: !Number.isInteger(value) });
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

/**
 * Tvar slova podle počtu v češtině: 1 transakce, 2–4 transakce,
 * 0 nebo 5+ transakcí. Desetinná čísla se nepočítají.
 */
export function pluralize(
  count: number,
  one: string,
  few: string,
  many: string,
): string {
  if (count === 1) {
    return one;
  }

  return count >= 2 && count <= 4 ? few : many;
}
