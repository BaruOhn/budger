// src/features/transactions/import/utils/importReview.ts
import type {
  EditableImportRow,
  ImportReviewRow,
  RepeatValue,
} from "../types";

export function createEditableImportRow(
  row: ImportReviewRow,
): EditableImportRow {
  return {
    id: row.id,
    date: row.date,
    amount: String(Math.abs(row.amount)),
    type:
      row.type === "income"
        ? "income"
        : "expense",
    note: row.note ?? row.counterparty ?? "",
    categoryId: row.categoryId ?? "",
    tagIds: row.tagIds ?? [],
    repeat: isRepeatValue(row.repeat)
      ? row.repeat
      : "none",
    included: true,
  };
}

export function parseAmount(value: string): number {
  const normalizedValue = value
    .trim()
    .replace(/\s/g, "")
    .replace(",", ".");

  const parsedValue = Number(normalizedValue);

  if (Number.isNaN(parsedValue)) {
    return 0;
  }

  return Math.abs(parsedValue);
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("cs-CZ", {
    style: "currency",
    currency: "CZK",
    maximumFractionDigits: 2,
  }).format(value);
}

export function isRepeatValue(
  value: string,
): value is RepeatValue {
  return (
    value === "none" ||
    value === "weekly" ||
    value === "monthly" ||
    value === "yearly"
  );
}