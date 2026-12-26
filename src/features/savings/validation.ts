import { isCategoryIconId } from "@/features/categories/category-icon-preset";
import { ActionError } from "@/lib/action-result";
import { isMoneyAmount } from "@/lib/amount";
import { parsePaletteColor } from "@/lib/default-colors";
import { parseTransactionDate } from "@/lib/transaction-date";
import {
  isSavingsMovementType,
  type SavingsMovementType,
} from "@/lib/transaction-type";

import { MAX_SAVINGS_GOAL_NAME_LENGTH } from "./constants";

export interface ParsedSavingsGoalInput {
  name: string;
  targetAmount: number;
  icon: string;
  color: string;
}

export interface ParsedSavingsMovement {
  amount: number;
  date: Date;
}

/**
 * Ověří údaje cíle spoření a vrátí je v uložitelné podobě.
 *
 * Server action jde zavolat s libovolnými daty, proto ověřujeme i typy
 * hodnot; ikonu přijmeme jen ze sady a barvu z palety.
 *
 * @throws {ActionError} když některá hodnota není platná.
 */
export function parseSavingsGoalInput(input: unknown): ParsedSavingsGoalInput {
  const data = (input ?? {}) as Record<string, unknown>;
  const name = typeof data.name === "string" ? data.name.trim() : "";

  if (!name) {
    throw new ActionError("Název cíle je povinný.");
  }

  if (name.length > MAX_SAVINGS_GOAL_NAME_LENGTH) {
    throw new ActionError(
      `Název cíle může mít maximálně ${MAX_SAVINGS_GOAL_NAME_LENGTH} znaků.`,
    );
  }

  if (!isMoneyAmount(data.targetAmount)) {
    throw new ActionError("Cílová částka musí být kladné číslo.");
  }

  if (typeof data.icon !== "string" || !isCategoryIconId(data.icon)) {
    throw new ActionError("Neplatná ikona cíle.");
  }

  return {
    name,
    targetAmount: data.targetAmount,
    icon: data.icon,
    color: parsePaletteColor(data.color),
  };
}

/**
 * Ověří částku a datum vkladu nebo výběru.
 *
 * @param amountMessage hláška pro neplatnou částku, liší se podle druhu
 *   pohybu.
 * @throws {ActionError} když částka nebo datum nejsou platné.
 */
export function parseSavingsMovementInput(
  input: unknown,
  amountMessage: string,
): ParsedSavingsMovement {
  const data = (input ?? {}) as Record<string, unknown>;

  if (!isMoneyAmount(data.amount)) {
    throw new ActionError(amountMessage);
  }

  return {
    amount: data.amount,
    date: parseTransactionDate(data.date, "Vyber platné datum."),
  };
}

/**
 * Ověří nový vklad nebo výběr: kromě částky a data i jeho druh, který
 * po založení už neměníme.
 *
 * @throws {ActionError} když druh, částka nebo datum nejsou platné.
 */
export function parseNewSavingsMovementInput(
  input: unknown,
): ParsedSavingsMovement & { type: SavingsMovementType } {
  const data = (input ?? {}) as Record<string, unknown>;

  if (!isSavingsMovementType(data.type)) {
    throw new ActionError("Neplatný typ pohybu spoření.");
  }

  const movement = parseSavingsMovementInput(
    data,
    data.type === "deposit"
      ? "Částka vkladu musí být kladné číslo."
      : "Částka výběru musí být kladné číslo.",
  );

  return { ...movement, type: data.type };
}
