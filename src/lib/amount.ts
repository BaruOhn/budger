/*
 * Převod částky mezi textem ve formuláři a číslem.
 *
 * Pole částky je textové, ne <input type="number">: číselné pole se
 * v českém prostředí chová v každém prohlížeči jinak (některé nepřijmou
 * desetinnou čárku), má šipky a kolečko myši v něm hodnotu přepisuje.
 */

// Hláška pro text, který `parseAmountInput` odmítne.
export const INVALID_AMOUNT_MESSAGE = "Zadej platnou částku, např. 1250,50.";

// Celá část a nejvýše dvě desetinná místa (haléře), oddělená čárkou nebo tečkou.
const AMOUNT_PATTERN = /^\d+(?:[.,]\d{1,2})?$/;

/**
 * Převede text z pole částky na číslo. Přijme desetinnou čárku i tečku
 * a mezery mezi tisíci („1 250,50“). Vrací `null`, když text není
 * platná nezáporná částka.
 */
export function parseAmountInput(value: string): number | null {
  // \s zahrnuje i nedělitelnou mezeru, kterou vkládá české formátování.
  const normalized = value.replace(/\s/g, "");

  if (!AMOUNT_PATTERN.test(normalized)) {
    return null;
  }

  return Number(normalized.replace(",", "."));
}

/**
 * Číslo jako text pro pole částky při úpravě záznamu: celé koruny bez
 * haléřů („1250“), jinak dvě místa („1250,50“, ne „1250,5“) – stejně
 * jako zobrazení částek (rozhodnutí 22).
 */
export function formatAmountInput(value: number): string {
  const hasHalere = Math.round(Math.abs(value) * 100) % 100 !== 0;

  return hasHalere ? value.toFixed(2).replace(".", ",") : value.toFixed(0);
}

/**
 * Odstraní znaky, které do částky nepatří (písmena, znaménko mínus…),
 * už při psaní. Platnost celé hodnoty ověřuje až `parseAmountInput`.
 */
export function sanitizeAmountInput(value: string): string {
  return value.replace(/[^\d.,\s]/g, "");
}

/*
 * Kontrola částky na serveru. Formulář sice částku ověří, ale server
 * action jde zavolat s libovolnou hodnotou, proto se kontroluje znovu.
 */

// Nejvyšší částka, kterou aplikace přijme (vejde se do Decimal(12,2)).
export const MAX_MONEY_AMOUNT = 999_999_999.99;

/**
 * Zaokrouhlí částku na haléře.
 */
export function roundMoneyAmount(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Ověří, že hodnota je použitelná částka: konečné kladné číslo
 * s nejvýše dvěma desetinnými místy, které nepřekračuje strop.
 *
 * `allowZero` povolí i nulu (např. limit kategorie v rozpočtu).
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

  // Částka s haléři se zaokrouhlením nezmění; 12,345 ano.
  return value <= MAX_MONEY_AMOUNT && roundMoneyAmount(value) === value;
}

/*
 * Částka se znaménkem – počáteční zůstatek peněženky (WAL-1) může být
 * záporný (účet v mínusu). Mínus se píše na začátek, „−“ i „-“.
 */

/**
 * Odstraní znaky, které do částky se znaménkem nepatří. Mínus nechá
 * jen na začátku a typografické „−“ převede na „-“.
 */
export function sanitizeSignedAmountInput(value: string): string {
  const normalized = value.replace(/−/g, "-").trimStart();
  const isNegative = normalized.startsWith("-");

  return `${isNegative ? "-" : ""}${sanitizeAmountInput(normalized)}`;
}

/**
 * Převede text z pole částky se znaménkem na číslo. Vrací `null`, když
 * text není platná částka; „-0“ je nula.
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
 * Ověří částku se znaménkem na serveru: konečné číslo s nejvýše dvěma
 * desetinnými místy, v absolutní hodnotě nejvýše strop.
 */
export function isSignedMoneyAmount(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    isMoneyAmount(Math.abs(value), { allowZero: true })
  );
}
