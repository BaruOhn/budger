import { hasHalere } from "@/lib/amount";

// Vytvoření formátovače je drahé, proto ho sdílíme mezi voláními.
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
 * Naformátuje částku v Kč, haléře zobrazí jen u částky, která je má
 * („1 250 Kč“, „80,50 Kč“).
 *
 * Na koruny nezaokrouhlujeme, aby součet vždy odpovídal položkám.
 */
export function formatCurrency(value: number): string {
  return (hasHalere(value) ? CURRENCY_FORMAT : WHOLE_CURRENCY_FORMAT).format(
    value,
  );
}

/**
 * Naformátuje částku se znaménkem pro seznamy („+ 1 000 Kč“,
 * „− 550,50 Kč“). Nula znaménko nemá.
 */
export function formatSignedCurrency(value: number): string {
  const sign = value > 0 ? "+ " : value < 0 ? "− " : "";

  return `${sign}${formatCurrency(Math.abs(value))}`;
}

/**
 * Naformátuje popisek osy grafu bez haléřů („10 000 Kč“).
 *
 * Jediná výjimka z pravidla `formatCurrency` (značky na ose jsou
 * zaokrouhlené hodnoty, ne skutečné částky, a haléře by osu přeplnily).
 */
export function formatAxisCurrency(value: number): string {
  return WHOLE_CURRENCY_FORMAT.format(value);
}

/**
 * Vrátí, kolik procent z cíle je splněno, v rozsahu 0–100 pro ukazatel
 * průběhu.
 *
 * @returns 0, pokud cíl není kladný.
 */
export function calculatePercentage(current: number, target: number): number {
  if (target <= 0) {
    return 0;
  }

  const percentage = Math.round((current / target) * 100);

  return Math.max(0, Math.min(percentage, 100));
}

/** Převede první písmeno na velké („úterý“ → „Úterý“). */
export function capitalizeFirstLetter(value: string): string {
  if (!value) {
    return value;
  }

  return value.charAt(0).toLocaleUpperCase("cs-CZ") + value.slice(1);
}

/**
 * Připojí k počtu slovo ve správném tvaru („1 vklad“, „3 vklady“,
 * „5 vkladů“). Počítá jen s celými čísly.
 */
export function formatCount(
  count: number,
  one: string,
  few: string,
  many: string,
): string {
  const word = count === 1 ? one : count >= 2 && count <= 4 ? few : many;

  return `${count} ${word}`;
}
