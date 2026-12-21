import { ActionError } from "@/lib/action-result";
import { isSignedMoneyAmount } from "@/lib/amount";
import { parsePaletteColor } from "@/lib/default-colors";

import type { WalletSetup } from "./types";

export const MAX_WALLET_NAME_LENGTH = 50;

export const OPENING_BALANCE_DESCRIPTION =
  "Kolik peněz máš teď na účtu nebo v hotovosti. Účet v mínusu zapiš s mínusem, např. -2500.";

export const INVALID_OPENING_BALANCE_MESSAGE =
  "Zadej platný počáteční zůstatek, např. 12500.";

/**
 * Ověří název a barvu peněženky a vrátí je v uložitelné podobě.
 *
 * Server action jde zavolat s libovolnými daty, proto ověřujeme i to,
 * že jde o řetězce.
 *
 * @throws {ActionError} když název chybí, je moc dlouhý nebo barva není z palety.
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
 * Ověří počáteční zůstatek: částku se znaménkem s nejvýše dvěma
 * desetinnými místy. Účet v mínusu má záporný zůstatek.
 *
 * @throws {ActionError} když částka není platná.
 */
export function parseOpeningBalance(value: unknown): number {
  if (!isSignedMoneyAmount(value)) {
    throw new ActionError(INVALID_OPENING_BALANCE_MESSAGE);
  }

  // Bez záporné nuly („-0“) v databázi.
  return value === 0 ? 0 : value;
}

/**
 * Ověří, s jakými kategoriemi a štítky se má nová peněženka založit.
 *
 * @throws {ActionError} když volba chybí nebo kopie nemá zdrojovou peněženku.
 */
export function parseWalletSetup(value: unknown): WalletSetup {
  const setup = (value ?? {}) as { mode?: unknown; sourceWalletId?: unknown };

  if (setup.mode === "defaults" || setup.mode === "empty") {
    return { mode: setup.mode };
  }

  if (
    setup.mode === "copy" &&
    typeof setup.sourceWalletId === "string" &&
    setup.sourceWalletId
  ) {
    return { mode: "copy", sourceWalletId: setup.sourceWalletId };
  }

  throw new ActionError("Vyber, s jakými kategoriemi a štítky začít.");
}
