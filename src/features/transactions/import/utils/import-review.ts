import { formatAmountInput, parseAmountInput } from "@/lib/amount";
import type { SavingsMovementType } from "@/lib/transaction-type";

import type {
  EditableImportRow,
  ImportReviewRow,
  TransactionType,
} from "../types";
import { canRepeatImportRow, isRepeatValue } from "../validation";

export function createEditableImportRow(
  row: ImportReviewRow,
): EditableImportRow {
  return {
    id: row.id,
    date: row.date,
    amount: formatAmountInput(Math.abs(row.amount)),
    type: row.type === "income" ? "income" : "expense",
    note: row.note ?? row.counterparty ?? "",
    /*
     * Navržený cíl spoření má přednost: vklad ani výběr nemá kategorii
     * a štítky (stejně jako při ruční volbě cíle).
     */
    categoryId: row.savingsGoalId ? "" : (row.categoryId ?? ""),
    savingsGoalId: row.savingsGoalId ?? "",
    tagIds: row.savingsGoalId ? [] : (row.tagIds ?? []),
    repeat:
      canRepeatImportRow(row) && isRepeatValue(row.repeat)
        ? row.repeat
        : "none",
    /*
     * Možnou duplicitu jen označíme a vyřazení necháme na uživateli;
     * předem vyřazený řádek by navíc nešel vybrat přes „Vybrat vše“.
     */
    included: !row.excluded,
    possibleDuplicate: row.possibleDuplicate,
  };
}

/*
 * Kategorie i cíle spoření jsou v jednom rozbalovacím seznamu.
 * Hodnota cíle má předponu, aby se nepletla s ID kategorie
 * (ID kategorií předponu nikdy nemají).
 */
const SAVINGS_GOAL_VALUE_PREFIX = "goal:";

export function toSavingsGoalPickerValue(goalId: string): string {
  return `${SAVINGS_GOAL_VALUE_PREFIX}${goalId}`;
}

/**
 * Vrátí hodnotu společného seznamu pro řádek: zvolený cíl, jinak kategorii.
 */
export function getRowPickerValue(
  row: Pick<EditableImportRow, "categoryId" | "savingsGoalId">,
): string {
  return row.savingsGoalId
    ? toSavingsGoalPickerValue(row.savingsGoalId)
    : row.categoryId;
}

/**
 * Rozloží hodnotu seznamu zpět na kategorii, nebo cíl spoření.
 */
export function parsePickerValue(
  value: string,
): Pick<EditableImportRow, "categoryId" | "savingsGoalId"> {
  if (value.startsWith(SAVINGS_GOAL_VALUE_PREFIX)) {
    return {
      categoryId: "",
      savingsGoalId: value.slice(SAVINGS_GOAL_VALUE_PREFIX.length),
    };
  }

  return { categoryId: value, savingsGoalId: "" };
}

/**
 * Vrátí typ pohybu spoření: odchozí platba zařazená do cíle je vklad,
 * příchozí výběr.
 */
export function getSavingsMovementType(
  direction: TransactionType,
): SavingsMovementType {
  return direction === "expense" ? "deposit" : "withdrawal";
}

/**
 * Sestaví data řádku pro serverovou action.
 *
 * Neplatnou částku převedeme na 0, aby ji odmítla společná validace.
 */
export function buildConfirmRowPayload(row: EditableImportRow) {
  const base = {
    id: row.id,
    amount: parseAmountInput(row.amount) ?? 0,
    date: row.date,
    note: row.note || undefined,
  };

  // Vklad nebo výběr: bez kategorie a štítků, opakovat jde jen vklad.
  if (row.savingsGoalId) {
    return {
      ...base,
      type: getSavingsMovementType(row.type),
      savingsGoalId: row.savingsGoalId,
      repeat: canRepeatImportRow(row) ? row.repeat : "none",
    };
  }

  return {
    ...base,
    type: row.type,
    categoryId: row.categoryId,
    tagIds: row.tagIds,
    repeat: row.repeat,
  };
}
