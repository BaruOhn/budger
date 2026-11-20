"use server";

import { randomUUID } from "node:crypto";

import { ActionError, runAction } from "@/lib/action-result";
import { roundMoneyAmount } from "@/lib/amount";

import { Prisma } from "@prisma/client";

import { revalidatePath } from "next/cache";

import { redirect } from "next/navigation";

import { requireWalletAccess } from "@/lib/auth-utils";

import { dateOnlyToUtcDate, dateToDateOnlyInTimeZone } from "@/lib/dateOnly";

import { HISTORY_TIME_ZONE } from "@/lib/history/period";

import { prisma } from "@/lib/prisma";

import { getParser } from "./parsers";

import {
  parseImportBankId,
  validateConfirmTransactionImportRows,
} from "./validation";

import { autoCategorizeImportRow } from "./utils/autoCategorize";

import { decodeUploadedFile } from "./utils/decodeFile";

import { buildImportConfirmationBatch } from "./utils/confirmationBatch";

import type { ConfirmTransactionImportRowInput } from "./types";

const MAX_TRANSACTION_ATTEMPTS = 3;

const IMPORT_CONFIRM_TIMEOUT_MS = 30_000;

// Rozpracovaný import starší než tento počet dní se při dalším nahrání zruší.
const STALE_PENDING_IMPORT_DAYS = 30;

/*
 * Zrušení importu: stav „cancelled“ a smazání jeho řádků.
 * Hlavička zůstává jako záznam, že výpis byl nahrán
 * (stejně jako u potvrzeného importu).
 */
async function cancelPendingImports(
  tx: Prisma.TransactionClient,
  walletId: string,
  where: Prisma.TransactionImportWhereInput,
): Promise<number> {
  const { count } = await tx.transactionImport.updateMany({
    where: { ...where, walletId, status: "pending" },

    data: { status: "cancelled" },
  });

  if (count > 0) {
    await tx.transactionImportRow.deleteMany({
      where: { import: { walletId, status: "cancelled" } },
    });
  }

  return count;
}

function isPrismaWriteConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2034"
  );
}

function revalidateImportViews(walletId: string): void {
  revalidatePath(`/${walletId}`);

  revalidatePath(`/${walletId}/transakce`);

  revalidatePath(`/${walletId}/pravidelne`);

  revalidatePath(`/${walletId}/rozpocty`);
}

export async function createTransactionImport(
  walletId: string,
  formData: FormData,
) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const bankId = parseImportBankId(formData.get("bankId"));

    const file = formData.get("file");

    if (!(file instanceof File)) {
      throw new ActionError("Soubor nebyl nahrán.");
    }

    const text = await decodeUploadedFile(file);

    const parser = getParser(bankId);

    const parsedRows = parser.parse(text);

    if (parsedRows.length === 0) {
      throw new ActionError("Soubor neobsahuje žádné transakce.");
    }

    /*
     * Opuštěné rozpracované importy se uklízejí líně,
     * při dalším nahrání (stejně jako pravidelné platby
     * se generují až při otevření peněženky).
     */
    const staleBefore = new Date(
      Date.now() - STALE_PENDING_IMPORT_DAYS * 24 * 60 * 60 * 1000,
    );

    await prisma.$transaction((tx) =>
      cancelPendingImports(tx, walletId, { createdAt: { lt: staleBefore } }),
    );

    const categories = await prisma.category.findMany({
      where: { walletId, archivedAt: null },

      select: { id: true, name: true, type: true },
    });

    const importBatch = await prisma.transactionImport.create({
      data: {
        walletId,

        bankId,

        fileName: file.name,

        rows: {
          create: parsedRows.map((row) => ({
            date: dateOnlyToUtcDate(row.date),

            // Výpis může obsahovat částku na víc desetinných míst.
            amount: roundMoneyAmount(row.amount),

            type: row.type,

            note: row.note,

            counterparty: row.counterparty,

            variableSymbol: row.variableSymbol,

            bankRawData: row.rawData ?? {},

            categoryId: autoCategorizeImportRow(row, categories),
          })),
        },
      },
    });

    redirect(`/${walletId}/import/${importBatch.id}`);
  });
}

export async function confirmTransactionImport(
  walletId: string,
  importId: string,
  rows: ConfirmTransactionImportRowInput[],
) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    /*
     * Server nevěří klientskému payloadu,
     * i když klient používá správné TS typy.
     */
    const validatedRows = validateConfirmTransactionImportRows(rows);

    const today = dateToDateOnlyInTimeZone(new Date(), HISTORY_TIME_ZONE);

    let lastError: unknown;

    let confirmed = false;

    for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt += 1) {
      try {
        await prisma.$transaction(
          async (tx) => {
            const importBatch = await tx.transactionImport.findFirst({
              where: {
                id: importId,

                walletId,
              },

              select: {
                id: true,

                status: true,

                rows: { select: { id: true } },
              },
            });

            if (!importBatch) {
              throw new ActionError("Import nebyl nalezen.");
            }

            if (importBatch.status !== "pending") {
              throw new ActionError("Import už byl potvrzen nebo zrušen.");
            }

            /*
             * Import označíme jako potvrzený
             * ještě před tvorbou transakcí.
             *
             * Změna je součástí stejné databázové
             * transakce. Při jakékoli další chybě
             * se automaticky vrátí na pending.
             */
            const claimResult = await tx.transactionImport.updateMany({
              where: {
                id: importId,

                walletId,

                status: "pending",
              },

              data: { status: "confirmed" },
            });

            if (claimResult.count !== 1) {
              throw new ActionError(
                "Import byl mezitím potvrzen jiným požadavkem.",
              );
            }

            const importRowIds = new Set(importBatch.rows.map((row) => row.id));

            for (const row of validatedRows) {
              if (!importRowIds.has(row.id)) {
                throw new ActionError(
                  `Řádek ${row.id} nepatří k potvrzovanému importu.`,
                );
              }
            }

            const categoryIds = Array.from(
              new Set(validatedRows.map((row) => row.categoryId)),
            );

            const tagIds = Array.from(
              new Set(validatedRows.flatMap((row) => row.tagIds)),
            );

            const [categories, tags] = await Promise.all([
              tx.category.findMany({
                where: {
                  walletId,
                  archivedAt: null,

                  id: { in: categoryIds },
                },

                select: {
                  id: true,

                  type: true,
                },
              }),

              tagIds.length > 0
                ? tx.tag.findMany({
                    where: {
                      walletId,
                      archivedAt: null,

                      id: { in: tagIds },
                    },

                    select: { id: true },
                  })
                : Promise.resolve([]),
            ]);

            if (categories.length !== categoryIds.length) {
              throw new ActionError(
                "Některá z vybraných kategorií neexistuje, je archivovaná nebo nepatří do této peněženky.",
              );
            }

            if (tags.length !== tagIds.length) {
              throw new ActionError(
                "Jeden nebo více vybraných štítků neexistuje, je archivovaných nebo nepatří do této peněženky.",
              );
            }

            const categoryById = new Map(
              categories.map((category) => [category.id, category]),
            );

            for (const row of validatedRows) {
              const category = categoryById.get(row.categoryId);

              if (!category) {
                throw new ActionError(
                  `Kategorie řádku ${row.id} nebyla nalezena.`,
                );
              }

              if (category.type !== row.type) {
                throw new ActionError(
                  `Kategorie řádku ${row.id} neodpovídá typu transakce.`,
                );
              }
            }

            /*
             * Vše se vkládá hromadně, takže počet dotazů
             * nezávisí na počtu řádků výpisu (dříve 2–4
             * dotazy na řádek a riziko vypršení transakce).
             */
            const batch = buildImportConfirmationBatch(validatedRows, {
              walletId,
              today,
              createId: randomUUID,
            });

            await tx.transaction.createMany({ data: batch.transactions });

            // Jeden dotaz na štítek, ne na transakci.
            for (const [tagId, transactionIds] of batch.transactionIdsByTagId) {
              await tx.tag.update({
                where: { id: tagId },

                data: {
                  transactions: {
                    connect: transactionIds.map((id) => ({ id })),
                  },
                },
              });
            }

            if (batch.recurringTransactions.length > 0) {
              await tx.recurringTransaction.createMany({
                data: batch.recurringTransactions,
              });

              await tx.recurringTransactionOccurrence.createMany({
                data: batch.recurringOccurrences,
              });
            }

            /*
             * Po potvrzení jsou řádky výpisu duplicitní
             * s vytvořenými transakcemi. Hlavička importu
             * zůstává jako záznam, že výpis byl nahrán.
             * Smazány jsou i řádky vyřazené z importu.
             */
            await tx.transactionImportRow.deleteMany({ where: { importId } });
          },
          {
            isolationLevel: "Serializable",

            // Pojistka pro velké výpisy (výchozí limit je 5 s).
            timeout: IMPORT_CONFIRM_TIMEOUT_MS,
          },
        );

        confirmed = true;

        break;
      } catch (error) {
        lastError = error;

        if (
          !isPrismaWriteConflict(error) ||
          attempt === MAX_TRANSACTION_ATTEMPTS
        ) {
          throw error;
        }
      }
    }

    if (!confirmed) {
      throw lastError ?? new Error("Import se nepodařilo potvrdit.");
    }

    revalidateImportViews(walletId);

    redirect(`/${walletId}/transakce`);
  });
}

/**
 * Zruší rozpracovaný import (uživatel ho nechce dokončit).
 */
export async function cancelTransactionImport(
  walletId: string,
  importId: string,
) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const cancelled = await prisma.$transaction((tx) =>
      cancelPendingImports(tx, walletId, { id: importId }),
    );

    if (cancelled === 0) {
      throw new ActionError("Import už byl potvrzen nebo zrušen.");
    }

    revalidatePath(`/${walletId}/import`);
  });
}
