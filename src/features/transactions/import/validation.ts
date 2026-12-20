import {
  isSavingsMovementType,
  parseTransactionKind,
} from "@/lib/transaction-type";
import { ActionError } from "@/lib/action-result";
import { isMoneyAmount } from "@/lib/amount";
import { isDateOnlyString } from "@/lib/date-only";

import type { ImportBankId } from "../constants";

import type {
  ConfirmSavingsImportRowInput,
  ConfirmTransactionImportRowInput,
  ImportDraftRowInput,
  RepeatValue,
  TransactionImportStatus,
} from "./types";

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
  if (
    value === "airbank" ||
    value === "csas" ||
    value === "csob" ||
    value === "universal"
  ) {
    return value;
  }

  throw new ActionError(`Neplatný identifikátor banky: ${String(value)}.`);
}

export function parseRepeatValue(value: unknown): RepeatValue {
  if (
    value === "none" ||
    value === "weekly" ||
    value === "monthly" ||
    value === "yearly"
  ) {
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

// Řádek importu, který se uloží jako vklad do cíle nebo výběr z cíle.
export function isSavingsImportRow(
  row: ConfirmTransactionImportRowInput,
): row is ConfirmSavingsImportRowInput {
  return isSavingsMovementType(row.type);
}

export function validateConfirmTransactionImportRows(
  value: unknown,
): ConfirmTransactionImportRowInput[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new ActionError("Import musí obsahovat alespoň jednu transakci.");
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

    if (rawRow.note !== undefined && typeof rawRow.note !== "string") {
      throw new ActionError(
        `Poznámka na řádku ${rowNumber} nemá platný formát.`,
      );
    }

    const normalizedNote =
      typeof rawRow.note === "string" ? rawRow.note.trim() : "";

    const base = {
      id,

      amount: rawRow.amount,

      date: rawRow.date,

      note: normalizedNote || undefined,
    };

    const type = parseTransactionKind(rawRow.type);

    /*
     * Vklad a výběr mají cíl spoření a nic z kategorizované
     * transakce – stejné pravidlo hlídá CHECK v databázi.
     */
    if (isSavingsMovementType(type)) {
      if (
        rawRow.categoryId !== undefined ||
        rawRow.tagIds !== undefined ||
        rawRow.repeat !== undefined
      ) {
        throw new ActionError(
          `Vklad nebo výběr na řádku ${rowNumber} nemůže mít kategorii, štítky ani opakování.`,
        );
      }

      return {
        ...base,

        type,

        savingsGoalId: parseRequiredString(
          rawRow.savingsGoalId,
          "cíl spoření",
          rowNumber,
        ),
      };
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

// Nejvíc řádků v jednom uložení rozpracovaného importu (ochrana serveru).
const MAX_DRAFT_ROWS = 5000;

// Delší poznámka se při uložení rozpracovaného importu zkrátí.
const MAX_DRAFT_NOTE_LENGTH = 1000;

function optionalId(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/**
 * Ověří rozpracovaný stav řádků pro „Dokončit později“. Na rozdíl od
 * potvrzení je benevolentní: řádek nemusí být hotový, takže neplatná
 * nebo chybějící hodnota (prázdná částka, neplatné datum) se jen
 * neuloží a zůstane původní. Chybu vyhodí jen nesmyslný formát dat.
 */
export function parseImportDraftRows(value: unknown): ImportDraftRowInput[] {
  if (!Array.isArray(value) || value.length > MAX_DRAFT_ROWS) {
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
          ? rawRow.note.trim().slice(0, MAX_DRAFT_NOTE_LENGTH)
          : "",

      categoryId: optionalId(rawRow.categoryId),

      savingsGoalId: optionalId(rawRow.savingsGoalId),

      tagIds,

      repeat:
        rawRow.repeat === "weekly" ||
        rawRow.repeat === "monthly" ||
        rawRow.repeat === "yearly"
          ? rawRow.repeat
          : "none",

      excluded: rawRow.excluded === true,
    };
  });
}
