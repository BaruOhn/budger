import { ActionError } from "@/lib/action-result";
import { isSignedMoneyAmount } from "@/lib/amount";
import { parsePaletteColor } from "@/lib/defaultColors";

/*
 * Validace vstupu peněženky. Soubor neimportuje nic serverového,
 * takže limit délky může použít i formulář v prohlížeči.
 */

export const MAX_WALLET_NAME_LENGTH = 50;

// Popis pole počátečního zůstatku ve formuláři nové peněženky i v Nastavení.
export const OPENING_BALANCE_DESCRIPTION =
  "Kolik peněz máš teď na účtu nebo v hotovosti. Připočte se k zůstatku, ne k příjmům. Účet v mínusu zapiš s mínusem, např. -2500.";

export const INVALID_OPENING_BALANCE_MESSAGE =
  "Zadej platný počáteční zůstatek, např. 12500.";

/**
 * Ověří název a barvu peněženky a vrátí je v uložitelné podobě.
 *
 * Hodnoty přicházejí z prohlížeče, a TypeScript typy tam nic
 * nezaručují: server action jde zavolat s libovolnými daty. Proto se
 * kontroluje i to, že jde o řetězce.
 */
export function parseWalletInput(input: { name: unknown; color: unknown }): {
  name: string;
  color: string;
} {
  const name = typeof input.name === "string" ? input.name.trim() : "";

  if (!name) {
    throw new ActionError("Zadej název peněženky.");
  }

  if (name.length > MAX_WALLET_NAME_LENGTH) {
    throw new ActionError(
      `Název peněženky může mít maximálně ${MAX_WALLET_NAME_LENGTH} znaků.`,
    );
  }

  return { name, color: parsePaletteColor(input.color) };
}

/**
 * Ověří počáteční zůstatek peněženky (WAL-1): částka se znaménkem
 * (může být záporná) s nejvýše dvěma desetinnými místy.
 */
export function parseOpeningBalance(value: unknown): number {
  if (!isSignedMoneyAmount(value)) {
    throw new ActionError(INVALID_OPENING_BALANCE_MESSAGE);
  }

  // Bez záporné nuly („-0“) v databázi.
  return value === 0 ? 0 : value;
}
