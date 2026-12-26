import { ActionError } from "@/lib/action-result";

/*
 * Rozpočet, kategorie, štítek, cíl spoření, pravidelná platba i peněženka
 * mají název se stejným pravidlem, aby se vešel do řádků seznamů
 * a nabídek. Formulář i server proto sdílejí jednu délku i hlášky.
 */
export const MAX_NAME_LENGTH = 50;

/**
 * Vrátí chybu názvu záznamu pro formulář, nebo `null`, když je název
 * platný.
 *
 * @param subject druhý pád druhu záznamu do hlášky, např. „rozpočtu“.
 */
export function recordNameError(value: string, subject: string): string | null {
  const name = value.trim();

  if (!name) {
    return `Zadej název ${subject}.`;
  }

  if (name.length > MAX_NAME_LENGTH) {
    return `Název ${subject} může mít maximálně ${MAX_NAME_LENGTH} znaků.`;
  }

  return null;
}

/**
 * Ověří název záznamu na serveru a vrátí ho oříznutý. Server action jde
 * zavolat s libovolnými daty, proto ověří i to, že jde o text.
 *
 * @param subject druhý pád druhu záznamu do hlášky, např. „rozpočtu“.
 * @throws {ActionError} se stejnou hláškou jako `recordNameError`.
 */
export function parseRecordName(value: unknown, subject: string): string {
  const name = typeof value === "string" ? value.trim() : "";
  const error = recordNameError(name, subject);

  if (error) {
    throw new ActionError(error);
  }

  return name;
}
