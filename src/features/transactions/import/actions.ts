"use server";

import { ActionError, runAction } from "@/lib/action-result";
import { roundMoneyAmount } from "@/lib/amount";

import { Prisma, RecurringOccurrenceStatus } from "@prisma/client";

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

import { getImportedRecurringSchedule } from "./utils/recurringSchedule";

import type { ConfirmTransactionImportRowInput } from "./types";

const MAX_TRANSACTION_ATTEMPTS = 3;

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

            for (const row of validatedRows) {
              const date = dateOnlyToUtcDate(row.date);

              /*
               * Uložíme také úpravy provedené
               * na kontrolní stránce.
               */
              await tx.transactionImportRow.update({
                where: { id: row.id },

                data: {
                  date,

                  amount: row.amount,

                  type: row.type,

                  note: row.note ?? null,

                  categoryId: row.categoryId,

                  tagIds: row.tagIds,

                  repeat: row.repeat,
                },
              });

              const transaction = await tx.transaction.create({
                data: {
                  walletId,

                  amount: row.amount,

                  type: row.type,

                  date,

                  note: row.note,

                  categoryId: row.categoryId,

                  tags:
                    row.tagIds.length > 0
                      ? { connect: row.tagIds.map((id) => ({ id })) }
                      : undefined,
                },
              });

              if (row.repeat !== "none") {
                const schedule = getImportedRecurringSchedule(
                  row.date,
                  row.repeat,
                  today,
                );

                const recurringTransaction =
                  await tx.recurringTransaction.create({
                    data: {
                      walletId,

                      name: row.note ?? "Opakovaná transakce",

                      amount: row.amount,

                      type: row.type,

                      frequency: schedule.frequency,

                      anchorDate: schedule.anchorDate,

                      /*
                       * První importovaný výskyt
                       * je už provedený. nextDate
                       * míří až na termín po dnešku.
                       */
                      nextDate: schedule.nextDate,

                      categoryId: row.categoryId,
                    },
                  });

                /*
                 * Importovanou transakci označíme
                 * jako již vytvořený výskyt plánu.
                 */
                await tx.recurringTransactionOccurrence.create({
                  data: {
                    scheduledDate: schedule.anchorDate,

                    status: RecurringOccurrenceStatus.GENERATED,

                    recurringTransactionId: recurringTransaction.id,

                    transactionId: transaction.id,
                  },
                });
              }
            }
          },
          { isolationLevel: "Serializable" },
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
