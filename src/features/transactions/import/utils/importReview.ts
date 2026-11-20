import type { EditableImportRow, ImportReviewRow, RepeatValue } from "../types";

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
    tagIds: row.tagIds ?? [],
    repeat: isRepeatValue(row.repeat) ? row.repeat : "none",
    // Možná duplicita je předem vyřazená, uživatel ji může vrátit.
    included: !row.possibleDuplicate,
    possibleDuplicate: row.possibleDuplicate,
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
