import { formatAmountInput, parseAmountInput } from "@/lib/amount";
import { matchesSearchText } from "@/lib/search-text";
import type { SavingsMovementType } from "@/lib/transaction-type";

import type {
  EditableImportRow,
  ImportDraftRowInput,
  ImportReviewRow,
  ImportReviewSummary,
  ReviewStatusFilter,
  ReviewTypeFilter,
  TransactionType,
} from "./types";
import { canRepeatImportRow, isRepeatValue } from "./validation";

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
    tagIds: row.savingsGoalId ? [] : row.tagIds,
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
 * Zařadí řádek do kategorie nebo cíle spoření podle hodnoty seznamu.
 *
 * Vklad a výběr nemají štítky, proto je při volbě cíle zrušíme.
 * Opakování zůstane jen vkladu.
 */
export function applyPickerValue(
  row: EditableImportRow,
  value: string,
): EditableImportRow {
  const changed = { ...row, ...parsePickerValue(value) };

  if (!changed.savingsGoalId) {
    return changed;
  }

  return {
    ...changed,
    tagIds: [],
    repeat: canRepeatImportRow(changed) ? row.repeat : "none",
  };
}

/** Přidá řádku štítek, nebo ho odebere, když ho řádek už má. */
export function toggleRowTag(
  row: EditableImportRow,
  tagId: string,
): EditableImportRow {
  return {
    ...row,
    tagIds: row.tagIds.includes(tagId)
      ? row.tagIds.filter((id) => id !== tagId)
      : [...row.tagIds, tagId],
  };
}

/*
 * Vklad ani výběr kategorii nepotřebuje. Vyřazený řádek neukládáme,
 * takže mu nechybí.
 */
function isMissingCategory(row: EditableImportRow): boolean {
  return row.included && !row.savingsGoalId && !row.categoryId;
}

/** Spočítá řádky pro souhrn a filtry v panelu kontroly. */
export function summarizeImportRows(
  rows: readonly EditableImportRow[],
): ImportReviewSummary {
  const includedCount = rows.filter((row) => row.included).length;

  return {
    includedRows: includedCount,
    skippedRows: rows.length - includedCount,
    missingCategories: rows.filter(isMissingCategory).length,

    // I vyřazené, filtr Možné duplicity je ukazuje taky.
    possibleDuplicates: rows.filter((row) => row.possibleDuplicate).length,
  };
}

function matchesStatus(
  row: EditableImportRow,
  status: ReviewStatusFilter,
): boolean {
  switch (status) {
    case "all":
      return true;
    case "missing-category":
      return isMissingCategory(row);
    case "possible-duplicate":
      return row.possibleDuplicate;
    case "excluded":
      return !row.included;
  }
}

/**
 * Vyfiltruje řádky podle typu, stavu a hledání v poznámce, názvu kategorie
 * nebo cíle a částce.
 *
 * Filtr běží při každém znaku v hledání nad tisíci řádků, proto kategorie
 * a cíle hledáme v mapě, ne procházením pole.
 */
export function filterImportRows(
  rows: readonly EditableImportRow[],
  filters: {
    type: ReviewTypeFilter;
    status: ReviewStatusFilter;
    search: string;
  },
  targets: {
    categoryById: ReadonlyMap<string, { name: string }>;
    savingsGoalById: ReadonlyMap<string, { name: string }>;
  },
): EditableImportRow[] {
  return rows.filter((row) => {
    // Vklad a výběr mají ve filtru vlastní typ, i když je výpis vede jako výdaj nebo příjem.
    const type = row.savingsGoalId ? "savings" : row.type;

    if (filters.type !== "all" && type !== filters.type) {
      return false;
    }

    if (!matchesStatus(row, filters.status)) {
      return false;
    }

    // Stejné hledání jako v Transakcích (bez diakritiky, víc slov).
    const searchableText = [
      row.note,
      targets.categoryById.get(row.categoryId)?.name ?? "",
      targets.savingsGoalById.get(row.savingsGoalId)?.name ?? "",
      row.amount,
    ].join(" ");

    return matchesSearchText(searchableText, filters.search);
  });
}

/**
 * Vrátí společný typ řádků.
 *
 * @returns `null` u smíšeného nebo prázdného výběru.
 */
export function getCommonRowType(
  rows: readonly EditableImportRow[],
): TransactionType | null {
  const types = new Set(rows.map((row) => row.type));

  return types.size === 1 ? rows[0].type : null;
}

/**
 * Vrátí typ pohybu spoření: odchozí platba zařazená do cíle je vklad,
 * příchozí výběr.
 */
function getSavingsMovementType(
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

/**
 * Sestaví data řádku pro „Dokončit později“.
 *
 * Posíláme i vyřazené a nedokončené řádky, aby se kontrola otevřela
 * ve stejném stavu. Neplatné hodnoty server jen neuloží.
 */
export function buildDraftRowPayload(
  row: EditableImportRow,
): ImportDraftRowInput {
  return {
    id: row.id,
    date: row.date,
    amount: parseAmountInput(row.amount),
    type: row.type,
    note: row.note,
    categoryId: row.categoryId || null,
    savingsGoalId: row.savingsGoalId || null,
    tagIds: row.tagIds,
    repeat: row.repeat,
    excluded: !row.included,
  };
}
