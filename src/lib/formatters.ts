// Formátovače se vytvoří jednou, ne při každém volání.
const CURRENCY_FORMAT = new Intl.NumberFormat("cs-CZ", {
  style: "currency",
  currency: "CZK",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const WHOLE_CURRENCY_FORMAT = new Intl.NumberFormat("cs-CZ", {
  style: "currency",
  currency: "CZK",
  maximumFractionDigits: 0,
});

/**
 * Částka v Kč s haléři jen tehdy, když nějaké má (rozhodnutí 22, upřesněno
 * 4. 12. 2026): „1 250 Kč“, ale „80,50 Kč“ – jedno pravidlo v celé
 * aplikaci, i pro součty. Nic se nezaokrouhluje na koruny, takže
 * částky vždy sedí; „,00“ by u většiny částek byl jen šum.
 */
export function formatCurrency(value: number): string {
  // Porovnání v haléřích, aby 12,999999 (chyba desetinných čísel) nebylo „13,00“.
  const hasHalere = Math.round(Math.abs(value) * 100) % 100 !== 0;

  return (hasHalere ? CURRENCY_FORMAT : WHOLE_CURRENCY_FORMAT).format(value);
}

/**
 * Částka se znaménkem jako v seznamech: „+ 1 000 Kč“, „− 550,50 Kč“
 * (pravé minus a mezera). Nula je bez znaménka.
 */
export function formatSignedCurrency(value: number): string {
  const sign = value > 0 ? "+ " : value < 0 ? "− " : "";

  return `${sign}${formatCurrency(Math.abs(value))}`;
}

/**
 * Popisek osy grafu bez haléřů („10 000 Kč“) – jediná výjimka, aby
 * osa nebyla přeplněná; jde o zaokrouhlené značky, ne o částky.
 */
export function formatAxisCurrency(value: number): string {
  return WHOLE_CURRENCY_FORMAT.format(value);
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
