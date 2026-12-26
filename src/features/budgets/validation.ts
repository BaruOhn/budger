import { ActionError } from "@/lib/action-result";
import { isMoneyAmount, roundMoneyAmount } from "@/lib/amount";
import { parsePaletteColor } from "@/lib/default-colors";

import { MAX_BUDGET_NAME_LENGTH } from "./constants";

export interface BudgetCategoryLimit {
  categoryId: string;
  amount: number;
}

export interface ParsedBudgetInput {
  name: string;
  totalAmount: number;
  categoryLimits: BudgetCategoryLimit[];

  // Bez barvy použije nový rozpočet výchozí a úprava barvu nezmění.
  color: string | undefined;
}

function parseBudgetName(value: unknown): string {
  const name = typeof value === "string" ? value.trim() : "";

  if (!name) {
    throw new ActionError("Název rozpočtu je povinný.");
  }

  if (name.length > MAX_BUDGET_NAME_LENGTH) {
    throw new ActionError(
      `Název rozpočtu může mít maximálně ${MAX_BUDGET_NAME_LENGTH} znaků.`,
    );
  }

  return name;
}

/**
 * Ověří limity kategorií rozpočtu (ID kategorie → částka) a vrátí je
 * jako seznam. Nulový limit znamená kategorii bez limitu, proto ho
 * vynechá.
 *
 * @throws {ActionError} když limit není platná částka nebo součet
 *   limitů překročí rozpočet.
 */
export function parseBudgetCategoryLimits(
  value: unknown,
  totalAmount: number,
): BudgetCategoryLimit[] {
  if (value === undefined || value === null) {
    return [];
  }

  if (typeof value !== "object" || Array.isArray(value)) {
    throw new ActionError("Neplatné limity kategorií.");
  }

  const limits: BudgetCategoryLimit[] = [];
  let allocatedAmount = 0;

  for (const [categoryId, amount] of Object.entries(value)) {
    if (!isMoneyAmount(amount, { allowZero: true })) {
      throw new ActionError(
        "Limit kategorie musí být nezáporné číslo s nejvýše dvěma desetinnými místy.",
      );
    }

    if (amount === 0) {
      continue;
    }

    limits.push({ categoryId, amount });

    // Bez zaokrouhlení by součet 0,1 + 0,2 překročil rozpočet 0,3.
    allocatedAmount = roundMoneyAmount(allocatedAmount + amount);
  }

  if (allocatedAmount > totalAmount) {
    throw new ActionError(
      "Součet limitů kategorií nesmí překročit celkový rozpočet.",
    );
  }

  return limits;
}

/**
 * Ověří údaje rozpočtu a vrátí je v uložitelné podobě.
 *
 * Server action jde zavolat s libovolnými daty, proto ověřujeme i typy
 * hodnot. Zda kategorie limitů patří do peněženky, ověří až akce
 * v databázové transakci.
 *
 * @throws {ActionError} když některá hodnota není platná.
 */
export function parseBudgetInput(input: unknown): ParsedBudgetInput {
  const data = (input ?? {}) as Record<string, unknown>;
  const name = parseBudgetName(data.name);

  if (!isMoneyAmount(data.totalAmount)) {
    throw new ActionError(
      "Celková částka rozpočtu musí být kladné číslo s nejvýše dvěma desetinnými místy.",
    );
  }

  return {
    name,
    totalAmount: data.totalAmount,
    categoryLimits: parseBudgetCategoryLimits(
      data.categoryLimits,
      data.totalAmount,
    ),
    color: data.color === undefined ? undefined : parsePaletteColor(data.color),
  };
}
