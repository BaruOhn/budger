import type { RecordAuthor } from "@/lib/record-author";
import type { Prisma } from "@prisma/client";

import type { DateOnlyString } from "@/lib/date-only";

import type { ImportBankId } from "../constants";
import type { CategoryIconId } from "@/features/categories/category-icon-preset";

export type { DateOnlyString } from "@/lib/date-only";

import type {
  SavingsMovementType,
  TransactionType,
} from "@/lib/transaction-type";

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
  // Měna účtu podle výpisu; bez sloupce s měnou chybí (bere se CZK).
  currency?: string;
  rawData?: Prisma.InputJsonObject;
}

export interface BankParser {
  bankId: ImportBankId;

  parse: (input: string) => ParsedImportTransaction[];
}

/*
 * Filtry kontroly importu jdou kombinovat: typ řádku a stav jsou dva
 * nezávislé výběry (např. výdaje + bez kategorie).
 */
export type ReviewTypeFilter = "all" | "expense" | "income" | "savings";

/*
 * Stav: jen řádky bez kategorie, jen možné duplicity, nebo jen
 * vyřazené (navzájem se vylučují).
 */
export type ReviewStatusFilter =
  "all" | "missing-category" | "possible-duplicate" | "excluded";

export interface ImportReviewCategoryOption {
  value: string;
  label: string;
  type: TransactionType;
  // Vzhled pro seznam stejný jako v oknech (MOD1c2).
  icon: CategoryIconId;
  color: string;
}

// Cíl spoření, do kterého jde řádek zařadit jako vklad nebo výběr.
export interface ImportReviewSavingsGoalOption {
  value: string;
  label: string;
  icon: CategoryIconId;
  color: string;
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

  // Navržený cíl spoření (vklad/výběr) z historie.
  savingsGoalId: string | null;
  tagIds: string[];
  repeat: RepeatValue;

  // Řádek vyřazený při kontrole a uložený „Dokončit později“.
  excluded: boolean;

  // Stejné datum, směr peněz a částka jako existující pohyb peněženky.
  possibleDuplicate: boolean;
}

export interface PendingTransactionImport {
  id: string;
  fileName: string;
  createdAt: string;
  rowCount: number;

  // Kdo import nahrál – jen ve sdílené peněžence (NEW-8 S4).
  author: RecordAuthor | null;
}

export interface ImportReviewData {
  importBatch: {
    id: string;
    bankId: ImportBankId;
    fileName: string;
    status: TransactionImportStatus;
    rows: ImportReviewRow[];

    // Řádky v cizí měně, které se z výpisu nenahrály.
    skippedForeignRows: number;
    skippedCurrencies: string[];
  };

  options: {
    categories: ImportReviewCategoryOption[];

    savingsGoals: ImportReviewSavingsGoalOption[];

    tags: ImportReviewTagOption[];

    repeats: ImportReviewRepeatOption[];
  };
}

export interface EditableImportRow {
  id: string;
  date: DateOnlyString;
  amount: string;
  // Směr peněz: výdaj = odchozí platba, příjem = příchozí.
  type: TransactionType;
  note: string;
  categoryId: string;
  // Vyplněný cíl mění řádek na vklad (výdaj) nebo výběr (příjem).
  savingsGoalId: string;
  tagIds: string[];
  repeat: RepeatValue;
  included: boolean;
  possibleDuplicate: boolean;
}

interface ConfirmImportRowBase {
  id: string;
  amount: number;
  date: DateOnlyString;
  note?: string;
}

// Příjem nebo výdaj s kategorií (případně se štítky a opakováním).
export interface ConfirmCategorizedImportRowInput extends ConfirmImportRowBase {
  type: TransactionType;
  categoryId: string;
  tagIds: string[];
  repeat: RepeatValue;
}

/*
 * Vklad do cíle nebo výběr z cíle: bez kategorie, štítků
 * i opakování – stejně jako pohyb zadaný na stránce Spoření.
 */
export interface ConfirmSavingsImportRowInput extends ConfirmImportRowBase {
  type: SavingsMovementType;
  savingsGoalId: string;
}

/**
 * Payload odeslaný z kontrolní stránky
 * do serverové action.
 *
 * Server musí všechny hodnoty znovu ověřit.
 */
/*
 * Rozpracovaný stav řádku při „Dokončit později“. Na rozdíl od
 * potvrzení nemusí být úplný (chybějící kategorie, prázdná částka),
 * nevyplněné nebo neplatné hodnoty se jen neuloží.
 */
export interface ImportDraftRowInput {
  id: string;
  date: string | null;
  amount: number | null;
  type: TransactionType | null;
  note: string;
  categoryId: string | null;
  savingsGoalId: string | null;
  tagIds: string[];
  repeat: RepeatValue;
  excluded: boolean;
}

export type ConfirmTransactionImportRowInput =
  ConfirmCategorizedImportRowInput | ConfirmSavingsImportRowInput;

export interface ImportReviewSummary {
  totalRows: number;
  includedRows: number;
  skippedRows: number;
  income: number;
  expenses: number;
  missingCategories: number;

  // Řádky označené jako možná duplicita (zahrnuté i vyřazené).
  possibleDuplicates: number;
  expenseRows: number;
  incomeRows: number;
  savingsRows: number;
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
