import {
  isDateOnlyString,
} from "@/lib/dateOnly";

import type {
  ImportBankId,
} from "../constants";

import type {
  ConfirmTransactionImportRowInput,
  ImportTransactionType,
  RepeatValue,
  TransactionImportStatus,
} from "./types";

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value ===
      "object" &&
    value !==
      null &&
    !Array.isArray(
      value,
    )
  );
}

function parseRequiredString(
  value: unknown,
  fieldName: string,
  rowNumber?: number,
): string {
  if (
    typeof value !==
    "string" ||
    !value.trim()
  ) {
    const rowLabel =
      rowNumber ===
      undefined
        ? ""
        : ` na řádku ${rowNumber}`;

    throw new Error(
      `Pole „${fieldName}“${rowLabel} nesmí být prázdné.`,
    );
  }

  return value.trim();
}

export function parseImportBankId(
  value: unknown,
): ImportBankId {
  if (
    value === "airbank" ||
    value === "csas" ||
    value === "csob" ||
    value === "universal"
  ) {
    return value;
  }

  throw new Error(
    `Neplatný identifikátor banky: ${String(value)}.`,
  );
}

export function parseImportTransactionType(
  value: unknown,
): ImportTransactionType {
  if (
    value === "income" ||
    value === "expense"
  ) {
    return value;
  }

  throw new Error(
    `Neplatný typ importované transakce: ${String(value)}.`,
  );
}

export function parseRepeatValue(
  value: unknown,
): RepeatValue {
  if (
    value === "none" ||
    value === "weekly" ||
    value === "monthly" ||
    value === "yearly"
  ) {
    return value;
  }

  throw new Error(
    `Neplatná frekvence importované transakce: ${String(value)}.`,
  );
}

export function parseTransactionImportStatus(
  value: unknown,
): TransactionImportStatus {
  if (
    value === "pending" ||
    value === "confirmed" ||
    value === "cancelled"
  ) {
    return value;
  }

  throw new Error(
    `Neplatný stav importu: ${String(value)}.`,
  );
}

export function validateConfirmTransactionImportRows(
  value: unknown,
): ConfirmTransactionImportRowInput[] {
  if (
    !Array.isArray(
      value,
    ) ||
    value.length ===
      0
  ) {
    throw new Error(
      "Import musí obsahovat alespoň jednu transakci.",
    );
  }

  const seenRowIds =
    new Set<string>();

  return value.map(
    (
      rawRow,
      index,
    ) => {
      const rowNumber =
        index +
        1;

      if (
        !isRecord(
          rawRow,
        )
      ) {
        throw new Error(
          `Importovaný řádek ${rowNumber} nemá platný formát.`,
        );
      }

      const id =
        parseRequiredString(
          rawRow.id,
          "id",
          rowNumber,
        );

      if (
        seenRowIds.has(
          id,
        )
      ) {
        throw new Error(
          `Řádek importu ${id} byl odeslán vícekrát.`,
        );
      }

      seenRowIds.add(
        id,
      );

      if (
        typeof rawRow.amount !==
          "number" ||
        !Number.isFinite(
          rawRow.amount,
        ) ||
        rawRow.amount <=
          0
      ) {
        throw new Error(
          `Částka na řádku ${rowNumber} musí být kladné číslo.`,
        );
      }

      if (
        typeof rawRow.date !==
          "string" ||
        !isDateOnlyString(
          rawRow.date,
        )
      ) {
        throw new Error(
          `Datum na řádku ${rowNumber} není platné kalendářní datum.`,
        );
      }

      const categoryId =
        parseRequiredString(
          rawRow.categoryId,
          "kategorie",
          rowNumber,
        );

      if (
        !Array.isArray(
          rawRow.tagIds,
        )
      ) {
        throw new Error(
          `Štítky na řádku ${rowNumber} nemají platný formát.`,
        );
      }

      const tagIds =
        Array.from(
          new Set(
            rawRow.tagIds.map(
              (
                tagId,
              ) =>
                parseRequiredString(
                  tagId,
                  "štítek",
                  rowNumber,
                ),
            ),
          ),
        );

      if (
        rawRow.note !==
          undefined &&
        typeof rawRow.note !==
          "string"
      ) {
        throw new Error(
          `Poznámka na řádku ${rowNumber} nemá platný formát.`,
        );
      }

      const normalizedNote =
        typeof rawRow.note ===
          "string"
          ? rawRow.note.trim()
          : "";

      return {
        id,

        amount:
          rawRow.amount,

        type:
          parseImportTransactionType(
            rawRow.type,
          ),

        date:
          rawRow.date,

        note:
          normalizedNote ||
          undefined,

        categoryId,

        tagIds,

        repeat:
          parseRepeatValue(
            rawRow.repeat,
          ),
      };
    },
  );
}