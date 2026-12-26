/*
 * Soubor neimportuje nic serverového: stejná pravidla ověří kontrola
 * importu v prohlížeči před odesláním i server po něm.
 */
import { ActionError } from "@/lib/action-result";
import { isMoneyAmount } from "@/lib/amount";
import { isDateOnlyString } from "@/lib/date-only";
import {
  isTransactionDateInRange,
  TRANSACTION_DATE_RANGE_MESSAGE,
} from "@/lib/transaction-date";
import {
  isSavingsMovementType,
  parseTransactionKind,
} from "@/lib/transaction-type";

import {
  MAX_IMPORT_ROWS,
  NOTE_MAX_LENGTH,
  SUPPORTED_IMPORT_BANKS,
  type ImportBankId,
} from "../constants";
import type {
  ConfirmSavingsImportRowInput,
  ConfirmTransactionImportRowInput,
  ImportDraftRowInput,
  RepeatValue,
  TransactionImportStatus,
  TransactionType,
} from "./types";

export const REPEAT_OPTIONS: readonly { value: RepeatValue; label: string }[] =
  [
    { value: "none", label: "Neopakovat" },
    { value: "weekly", label: "Každý týden" },
    { value: "monthly", label: "Každý měsíc" },
    { value: "yearly", label: "Každý rok" },
  ];

export function isRepeatValue(value: unknown): value is RepeatValue {
  return REPEAT_OPTIONS.some((option) => option.value === value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseRequiredString(
  value: unknown,
  fieldName: string,
  rowNumber?: number,
): string {
  if (typeof value !== "string" || !value.trim()) {
    const rowLabel = rowNumber === undefined ? "" : ` na řádku ${rowNumber}`;

    throw new ActionError(`Pole „${fieldName}“${rowLabel} nesmí být prázdné.`);
  }

  return value.trim();
}

export function parseImportBankId(value: unknown): ImportBankId {
  const bank = SUPPORTED_IMPORT_BANKS.find((item) => item.id === value);

  if (bank) {
    return bank.id;
  }

  throw new ActionError(`Neplatný identifikátor banky: ${String(value)}.`);
}

export function parseRepeatValue(value: unknown): RepeatValue {
  if (isRepeatValue(value)) {
    return value;
  }

  throw new ActionError(
    `Neplatná frekvence importované transakce: ${String(value)}.`,
  );
}

export function parseTransactionImportStatus(
  value: unknown,
): TransactionImportStatus {
  if (value === "pending" || value === "confirmed" || value === "cancelled") {
    return value;
  }

  throw new ActionError(`Neplatný stav importu: ${String(value)}.`);
}

export function isSavingsImportRow(
  row: ConfirmTransactionImportRowInput,
): row is ConfirmSavingsImportRowInput {
  return isSavingsMovementType(row.type);
}

/**
 * Zjistí, jestli řádek kontroly importu smí mít opakování. Řádek s cílem
 * spoření je vklad (odchozí platba), nebo výběr, a pravidelný výběr
 * aplikace nezná.
 */
export function canRepeatImportRow(row: {
  savingsGoalId: string | null;
  type: TransactionType | null;
}): boolean {
  return !row.savingsGoalId || row.type === "expense";
}

/**
 * Ověří řádky potvrzovaného importu. Na rozdíl od rozpracovaného importu
 * musí být každý řádek úplný.
 *
 * @throws {ActionError} s číslem řádku, když některá hodnota není platná.
 */
export function validateConfirmTransactionImportRows(
  value: unknown,
): ConfirmTransactionImportRowInput[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new ActionError("Import musí obsahovat alespoň jednu transakci.");
  }

  if (value.length > MAX_IMPORT_ROWS) {
    throw new ActionError(
      `Najednou jde uložit nejvýš ${MAX_IMPORT_ROWS} transakcí.`,
    );
  }

  const seenRowIds = new Set<string>();

  return value.map((rawRow, index) => {
    const rowNumber = index + 1;

    if (!isRecord(rawRow)) {
      throw new ActionError(
        `Importovaný řádek ${rowNumber} nemá platný formát.`,
      );
    }

    const id = parseRequiredString(rawRow.id, "id", rowNumber);

    if (seenRowIds.has(id)) {
      throw new ActionError(`Řádek importu ${id} byl odeslán vícekrát.`);
    }

    seenRowIds.add(id);

    if (!isMoneyAmount(rawRow.amount)) {
      throw new ActionError(
        `Částka na řádku ${rowNumber} musí být kladné číslo s nejvýše dvěma desetinnými místy.`,
      );
    }

    if (typeof rawRow.date !== "string" || !isDateOnlyString(rawRow.date)) {
      throw new ActionError(
        `Datum na řádku ${rowNumber} není platné kalendářní datum.`,
      );
    }

    if (!isTransactionDateInRange(rawRow.date)) {
      throw new ActionError(
        `Řádek ${rowNumber}: ${TRANSACTION_DATE_RANGE_MESSAGE}`,
      );
    }

    if (rawRow.note !== undefined && typeof rawRow.note !== "string") {
      throw new ActionError(
        `Poznámka na řádku ${rowNumber} nemá platný formát.`,
      );
    }

    const normalizedNote =
      typeof rawRow.note === "string" ? rawRow.note.trim() : "";

    if (normalizedNote.length > NOTE_MAX_LENGTH) {
      throw new ActionError(
        `Poznámka na řádku ${rowNumber} může mít maximálně ${NOTE_MAX_LENGTH} znaků.`,
      );
    }

    const base = {
      id,
      amount: rawRow.amount,
      date: rawRow.date,
      note: normalizedNote || undefined,
    };

    const type = parseTransactionKind(rawRow.type);

    // Stejné pravidlo hlídá CHECK v databázi.
    if (isSavingsMovementType(type)) {
      if (rawRow.categoryId !== undefined || rawRow.tagIds !== undefined) {
        throw new ActionError(
          `Vklad nebo výběr na řádku ${rowNumber} nemůže mít kategorii ani štítky.`,
        );
      }

      const savingsGoalId = parseRequiredString(
        rawRow.savingsGoalId,
        "cíl spoření",
        rowNumber,
      );
      const repeat = parseRepeatValue(rawRow.repeat);

      // Pravidelný plán s cílem spoření databáze povolí jen pro vklad.
      if (type === "withdrawal" && repeat !== "none") {
        throw new ActionError(
          `Výběr na řádku ${rowNumber} nemůže mít opakování.`,
        );
      }

      return { ...base, type, savingsGoalId, repeat };
    }

    if (rawRow.savingsGoalId !== undefined) {
      throw new ActionError(
        `Příjem nebo výdaj na řádku ${rowNumber} nemůže mít cíl spoření.`,
      );
    }

    return {
      ...base,
      type,
      categoryId: parseRequiredString(
        rawRow.categoryId,
        "kategorie",
        rowNumber,
      ),
      tagIds: parseTagIds(rawRow.tagIds, rowNumber),
      repeat: parseRepeatValue(rawRow.repeat),
    };
  });
}

function parseTagIds(value: unknown, rowNumber: number): string[] {
  if (!Array.isArray(value)) {
    throw new ActionError(`Štítky na řádku ${rowNumber} nemají platný formát.`);
  }

  return Array.from(
    new Set(
      value.map((tagId) => parseRequiredString(tagId, "štítek", rowNumber)),
    ),
  );
}

function optionalId(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/**
 * Ověří rozpracovaný stav řádků pro Dokončit později.
 *
 * Řádek ještě nemusí být hotový, proto je ověření benevolentní: neplatnou
 * nebo chybějící hodnotu jen neuložíme a zůstane původní. Delší poznámku
 * zkrátíme.
 *
 * @throws {ActionError} jen u nesmyslného formátu dat.
 */
export function parseImportDraftRows(value: unknown): ImportDraftRowInput[] {
  if (!Array.isArray(value) || value.length > MAX_IMPORT_ROWS) {
    throw new ActionError("Rozpracovaný import se nepodařilo uložit.");
  }

  const seenRowIds = new Set<string>();

  return value.map((rawRow): ImportDraftRowInput => {
    if (!isRecord(rawRow) || typeof rawRow.id !== "string") {
      throw new ActionError("Rozpracovaný import se nepodařilo uložit.");
    }

    if (seenRowIds.has(rawRow.id)) {
      throw new ActionError(`Řádek importu ${rawRow.id} byl odeslán vícekrát.`);
    }

    seenRowIds.add(rawRow.id);

    const tagIds = Array.isArray(rawRow.tagIds)
      ? [...new Set(rawRow.tagIds.map(optionalId).filter((id) => id !== null))]
      : [];

    return {
      id: rawRow.id,
      date:
        typeof rawRow.date === "string" && isDateOnlyString(rawRow.date)
          ? rawRow.date
          : null,
      amount: isMoneyAmount(rawRow.amount) ? rawRow.amount : null,
      type:
        rawRow.type === "income" || rawRow.type === "expense"
          ? rawRow.type
          : null,
      note:
        typeof rawRow.note === "string"
          ? rawRow.note.trim().slice(0, NOTE_MAX_LENGTH)
          : "",
      categoryId: optionalId(rawRow.categoryId),
      savingsGoalId: optionalId(rawRow.savingsGoalId),
      tagIds,
      repeat: isRepeatValue(rawRow.repeat) ? rawRow.repeat : "none",
      excluded: rawRow.excluded === true,
    };
  });
}
