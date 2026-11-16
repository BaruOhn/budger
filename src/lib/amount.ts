/*
 * Převod částky mezi textem ve formuláři a číslem.
 *
 * Pole částky je textové, ne <input type="number">: číselné pole se
 * v českém prostředí chová v každém prohlížeči jinak (některé nepřijmou
 * desetinnou čárku), má šipky a kolečko myši v něm hodnotu přepisuje.
 */

// Hláška pro text, který `parseAmountInput` odmítne.
export const INVALID_AMOUNT_MESSAGE = "Zadejte platnou částku, např. 1250,50.";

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
 * Číslo jako text pro pole částky při úpravě záznamu (1250.5 → „1250,5“).
 */
export function formatAmountInput(value: number): string {
  return String(value).replace(".", ",");
}

/**
 * Odstraní znaky, které do částky nepatří (písmena, znaménko mínus…),
 * už při psaní. Platnost celé hodnoty ověřuje až `parseAmountInput`.
 */
export function sanitizeAmountInput(value: string): string {
  return value.replace(/[^\d.,\s]/g, "");
}
