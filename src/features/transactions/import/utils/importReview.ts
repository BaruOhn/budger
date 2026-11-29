import type { SavingsMovementType } from "@/lib/transaction-type";

import type {
  EditableImportRow,
  ImportReviewRow,
  RepeatValue,
  TransactionType,
} from "../types";

export function createEditableImportRow(
  row: ImportReviewRow,
): EditableImportRow {
  return {
    id: row.id,
    date: row.date,
    amount: String(Math.abs(row.amount)),
    type: row.type === "income" ? "income" : "expense",
    note: row.note ?? row.counterparty ?? "",
    categoryId: row.categoryId ?? "",
    savingsGoalId: "",
    tagIds: row.tagIds ?? [],
    repeat: isRepeatValue(row.repeat) ? row.repeat : "none",
    // Možná duplicita je předem vyřazená, uživatel ji může vrátit.
    included: !row.possibleDuplicate,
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

// Hodnota seznamu pro řádek: zvolený cíl, jinak kategorie.
export function getRowPickerValue(
  row: Pick<EditableImportRow, "categoryId" | "savingsGoalId">,
): string {
  return row.savingsGoalId
    ? toSavingsGoalPickerValue(row.savingsGoalId)
    : row.categoryId;
}

// Rozloží hodnotu seznamu zpět na kategorii, nebo cíl spoření.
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
 * Odchozí platba zařazená do cíle je vklad, příchozí výběr.
 */
export function getSavingsMovementType(
  direction: TransactionType,
): SavingsMovementType {
  return direction === "expense" ? "deposit" : "withdrawal";
}

/**
 * Data řádku pro serverovou action. Neplatná částka se převede
 * na 0 a společná validace ji následně odmítne.
 */
export function buildConfirmRowPayload(row: EditableImportRow) {
  const base = {
    id: row.id,

    amount: parseAmount(row.amount),

    date: row.date,

    note: row.note || undefined,
  };

  // Vklad nebo výběr: bez kategorie, štítků i opakování.
  if (row.savingsGoalId) {
    return {
      ...base,

      type: getSavingsMovementType(row.type),

      savingsGoalId: row.savingsGoalId,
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

export function parseAmount(value: string): number {
  const normalizedValue = value.trim().replace(/\s/g, "").replace(",", ".");

  const parsedValue = Number(normalizedValue);

  if (Number.isNaN(parsedValue)) {
    return 0;
  }

  return Math.abs(parsedValue);
}

function isRepeatValue(value: string): value is RepeatValue {
  return (
    value === "none" ||
    value === "weekly" ||
    value === "monthly" ||
    value === "yearly"
  );
}
