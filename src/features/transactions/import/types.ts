import type { Prisma } from "@prisma/client";

import type { DateOnlyString } from "@/lib/dateOnly";

import type { ImportBankId } from "../constants";

export type { DateOnlyString } from "@/lib/dateOnly";

import type { TransactionType } from "@/lib/transaction-type";

// Typ je společný pro celou aplikaci, tady se jen znovu exportuje.
export type { TransactionType };

export type TransactionImportStatus = "pending" | "confirmed" | "cancelled";

export type RepeatValue = "none" | "weekly" | "monthly" | "yearly";

export interface ParsedImportTransaction {
  date: DateOnlyString;
  amount: number;
  type: TransactionType;
  note?: string;
  counterparty?: string;
  variableSymbol?: string;
  rawData?: Prisma.InputJsonObject;
}

export interface BankParser {
  bankId: ImportBankId;

  parse: (input: string) => ParsedImportTransaction[];
}

export type ReviewFilter =
  "all" | "missing-category" | "income" | "expense" | "excluded";

export interface ImportReviewCategoryOption {
  value: string;
  label: string;
  type: TransactionType;
}

export interface ImportReviewTagOption {
  id: string;
  label: string;
  color: string;
}

export interface ImportReviewRepeatOption {
  value: RepeatValue;
  label: string;
}

export interface ImportReviewRow {
  id: string;
  date: DateOnlyString;
  amount: number;
  type: TransactionType;
  note: string | null;
  counterparty: string | null;
  variableSymbol: string | null;
  categoryId: string | null;
  tagIds: string[];
  repeat: RepeatValue;

  // Stejné datum, typ a částka jako existující transakce peněženky.
  possibleDuplicate: boolean;
}

export interface PendingTransactionImport {
  id: string;
  fileName: string;
  createdAt: string;
  rowCount: number;
}

export interface ImportReviewData {
  importBatch: {
    id: string;
    bankId: ImportBankId;
    fileName: string;
    status: TransactionImportStatus;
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
  type: TransactionType;
  note: string;
  categoryId: string;
  tagIds: string[];
  repeat: RepeatValue;
  included: boolean;
  possibleDuplicate: boolean;
}

/**
 * Payload odeslaný z kontrolní stránky
 * do serverové action.
 *
 * Server musí všechny hodnoty znovu ověřit.
 */
export interface ConfirmTransactionImportRowInput {
  id: string;
  amount: number;
  type: TransactionType;
  date: DateOnlyString;
  note?: string;
  categoryId: string;
  tagIds: string[];
  repeat: RepeatValue;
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

export type UpdateEditableImportRow = <K extends keyof EditableImportRow>(
  rowId: string,
  key: K,
  value: EditableImportRow[K],
) => void;
