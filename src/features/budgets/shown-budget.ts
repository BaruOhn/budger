import type { Prisma } from "@prisma/client";

/** Vrátí část dotazu na rozpočty, která načte jen připnutí daného uživatele. */
export function pinsOfUser(userId: string) {
  return {
    where: { userId },
    select: { userId: true },
  } satisfies Prisma.Budget$pinsArgs;
}

/** Zjistí, jestli má rozpočet připnutý uživatel, pro kterého jsme ho načetli. */
export function isBudgetPinned(budget: { pins: readonly unknown[] }): boolean {
  return budget.pins.length > 0;
}

/**
 * Vybere rozpočet měsíce, který uživatel uvidí na Přehledu: připnutý,
 * jinak první.
 *
 * @param monthBudgets rozpočty měsíce od nejdřív založeného.
 * @returns `null`, když měsíc rozpočet nemá.
 */
export function findShownBudget<Budget extends { pins: readonly unknown[] }>(
  monthBudgets: readonly Budget[],
): Budget | null {
  return monthBudgets.find(isBudgetPinned) ?? monthBudgets[0] ?? null;
}
