import { ActionError } from "@/lib/action-result";

/**
 * Ověří seznam ID z formuláře (štítky, rozpočty) a vrátí ho bez
 * duplicit. Chybějící seznam je prázdný.
 *
 * Zda ID patří do peněženky, ověří až akce v databázové transakci.
 *
 * @throws {ActionError} s předanou hláškou, když hodnota není seznam
 *   neprázdných textů.
 */
export function parseIdList(value: unknown, message: string): string[] {
  if (value === undefined || value === null) {
    return [];
  }

  if (
    !Array.isArray(value) ||
    !value.every((id) => typeof id === "string" && id)
  ) {
    throw new ActionError(message);
  }

  return [...new Set(value as string[])];
}

/**
 * Ověří povinné ID z formuláře (kategorie, cíl spoření). Zda záznam
 * v peněžence je, ověří až akce v databázové transakci.
 *
 * @throws {ActionError} s předanou hláškou, když hodnota není neprázdný
 *   text.
 */
export function parseRequiredId(value: unknown, message: string): string {
  if (typeof value !== "string" || !value) {
    throw new ActionError(message);
  }

  return value;
}
