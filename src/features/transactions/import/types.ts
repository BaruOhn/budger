import type { Prisma } from "@prisma/client";
import type { ImportBankId } from "../constants";

/**
 * Kalendářní datum bez času a časového pásma.
 * Formát: YYYY-MM-DD
 */
export type DateOnlyString = string;

export type ImportTransactionType =
  | "income"
  | "expense";

export interface ParsedImportTransaction {
  date: DateOnlyString;
  amount: number;
  type: ImportTransactionType;
  note?: string;
  counterparty?: string;
  variableSymbol?: string;
  rawData?: Prisma.InputJsonObject;
}

export interface BankParser {
  bankId: ImportBankId;
  parse: (
    input: string,
  ) => ParsedImportTransaction[];
}

export type RepeatValue =
  | "none"
  | "weekly"
  | "monthly"
  | "yearly";

export type ReviewFilter =
  | "all"
  | "missing-category"
  | "income"
  | "expense"
  | "excluded";

export interface ImportReviewCategoryOption {
  value: string;
  label: string;
  type: string;
}

export interface ImportReviewTagOption {
  id: string;
  label: string;
}

export interface ImportReviewRepeatOption {
  value: string;
  label: string;
}

export interface ImportReviewRow {
  id: string;
  date: DateOnlyString;
  amount: number;
  type: string;
  note: string | null;
  counterparty: string | null;
  variableSymbol: string | null;
  categoryId: string | null;
  tagIds: string[];
  repeat: string;
}

export interface ImportReviewData {
  importBatch: {
    id: string;
    bankId: string;
    fileName: string;
    status: string;
    rows: ImportReviewRow[];
  };
  options: {
    categories: ImportReviewCategoryOption[];
    tags: ImportReviewTagOption[];
    repeats: ImportReviewRepeatOption[];
  };
}

export interface EditableImportRow {
  id: string;
  date: DateOnlyString;
  amount: string;
  type: ImportTransactionType;
  note: string;
  categoryId: string;
  tagIds: string[];
  repeat: RepeatValue;
  included: boolean;
}

export interface ImportReviewSummary {
  totalRows: number;
  includedRows: number;
  skippedRows: number;
  income: number;
  expenses: number;
  missingCategories: number;
  expenseRows: number;
  incomeRows: number;
}

export interface ImportReviewClientPageProps {
  walletId: string;
  data: ImportReviewData;
}

export type UpdateEditableImportRow = <
  K extends keyof EditableImportRow,
>(
  rowId: string,
  key: K,
  value: EditableImportRow[K],
) => void;