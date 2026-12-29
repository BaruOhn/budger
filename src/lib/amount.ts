/*
 * Pole částky necháváme textové, ne `<input type="number">`: číselné pole se
 * v každém prohlížeči chová jinak (některé nepřijmou desetinnou čárku)
 * a kolečko myši v něm přepisuje hodnotu.
 */

export const INVALID_AMOUNT_MESSAGE = "Zadej platnou částku, např. 1250,50.";

const NON_POSITIVE_AMOUNT_MESSAGE = "Zadej částku vyšší než nula.";

/**
 * Vrátí chybu pole s kladnou částkou (výdaj, příjem, vklad), nebo `null`,
 * když je částka platná. Čeká výsledek `parseAmountInput`.
 */
export function positiveAmountError(amount: number | null): string | null {
  if (amount === null) {
    return INVALID_AMOUNT_MESSAGE;
  }

  return amount > 0 ? null : NON_POSITIVE_AMOUNT_MESSAGE;
}

const AMOUNT_PATTERN = /^\d+(?:[.,]\d{1,2})?$/;

/**
 * Převede text z pole částky na číslo. Přijme desetinnou čárku i tečku
 * a mezery mezi tisíci („1 250,50“).
 *
 * @returns `null`, pokud text není platná nezáporná částka.
 */
export function parseAmountInput(value: string): number | null {
  // \s zahrnuje i nedělitelnou mezeru, kterou vkládá české formátování čísel.
  const normalized = value.replace(/\s/g, "");

  if (!AMOUNT_PATTERN.test(normalized)) {
    return null;
  }

  return Number(normalized.replace(",", "."));
}

/**
 * Zjistí, zda má částka haléře.
 *
 * Porovnáváme po zaokrouhlení na haléře, aby nepřesnost desetinných čísel
 * (12,999999) nevypadala jako haléře.
 */
export function hasHalere(value: number): boolean {
  return Math.round(Math.abs(value) * 100) % 100 !== 0;
}

/**
 * Převede částku na text pro pole formuláře: „1250“, nebo „1250,50“
 * (vždy dvě místa, ne „1250,5“) – stejně jako `formatCurrency`.
 */
export function formatAmountInput(value: number): string {
  return hasHalere(value)
    ? value.toFixed(2).replace(".", ",")
    : value.toFixed(0);
}

/**
 * Odstraní při psaní znaky, které do částky nepatří.
 *
 * Celou hodnotu ověříme až při odeslání (`parseAmountInput`), aby
 * rozepsaná částka („12,“) nehlásila chybu.
 */
export function sanitizeAmountInput(value: string): string {
  return value.replace(/[^\d.,\s]/g, "");
}

/*
 * Nejvyšší částka, kterou aplikace přijme. Sloupec `Decimal(12,2)` pojme
 * i desetkrát vyšší, pro osobní finance ale miliarda stačí.
 */
export const MAX_MONEY_AMOUNT = 999_999_999.99;

/** Zaokrouhlí částku na haléře. */
export function roundMoneyAmount(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Ověří, že hodnota je kladná částka s nejvýše dvěma desetinnými místy
 * a nepřekračuje `MAX_MONEY_AMOUNT`.
 *
 * Na serveru ověřujeme i částku, kterou už ověřil formulář, protože server
 * action jde zavolat s libovolnou hodnotou.
 *
 * @param allowZero Povolí i nulu (např. limit kategorie v rozpočtu).
 */
export function isMoneyAmount(
  value: unknown,
  { allowZero = false }: { allowZero?: boolean } = {},
): value is number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return false;
  }

  if (value < 0 || (value === 0 && !allowZero)) {
    return false;
  }

  // Zaokrouhlení na haléře změní jen částku s víc desetinnými místy.
  return value <= MAX_MONEY_AMOUNT && roundMoneyAmount(value) === value;
}

/*
 * Částku se znaménkem používáme jen pro počáteční zůstatek peněženky
 * (účet v mínusu).
 */

/**
 * Odstraní při psaní znaky, které do částky se znaménkem nepatří. Mínus
 * nechá jen na začátku; typografické „−“ (např. zkopírované z výpisu)
 * převede na „-“.
 */
export function sanitizeSignedAmountInput(value: string): string {
  const normalized = value.replace(/−/g, "-").trimStart();
  const isNegative = normalized.startsWith("-");

  return `${isNegative ? "-" : ""}${sanitizeAmountInput(normalized)}`;
}

/**
 * Převede text z pole částky se znaménkem na číslo; „-0“ je nula.
 *
 * @returns `null`, pokud text není platná částka.
 */
export function parseSignedAmountInput(value: string): number | null {
  const normalized = value.replace(/−/g, "-").trim();
  const isNegative = normalized.startsWith("-");

  const amount = parseAmountInput(
    isNegative ? normalized.slice(1) : normalized,
  );

  if (amount === null) {
    return null;
  }

  return isNegative && amount !== 0 ? -amount : amount;
}

/**
 * Ověří částku se znaménkem: nejvýše dvě desetinná místa a absolutní
 * hodnota do `MAX_MONEY_AMOUNT`.
 */
export function isSignedMoneyAmount(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    isMoneyAmount(Math.abs(value), { allowZero: true })
  );
}
