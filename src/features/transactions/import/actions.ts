"use server";

import { randomUUID } from "node:crypto";

import { ActionError, runAction } from "@/lib/action-result";
import { roundMoneyAmount } from "@/lib/amount";

import type { Prisma } from "@prisma/client";

import { revalidatePath } from "next/cache";

import { redirect } from "next/navigation";

import { requireWalletAccess } from "@/lib/auth-utils";

import { dateOnlyToUtcDate, dateToDateOnlyInTimeZone } from "@/lib/date-only";

import { HISTORY_TIME_ZONE } from "@/lib/history/period";

import { prisma } from "@/lib/prisma";

import { runTransactionWithRetry } from "@/lib/prisma-transaction";

import { requireUsableCategories } from "@/features/categories/usable-categories";

import { requireUsableTags } from "@/features/tags/usable-tags";

import { getParser } from "./parsers";

import {
  IMPORT_CONFIRMED_QUERY_PARAM,
  IMPORT_CONFIRMED_QUERY_VALUE,
} from "../constants";

import { withSavingsGoalsBalanceCheck } from "@/features/savings/goal-movements";

import {
  isSavingsImportRow,
  parseImportBankId,
  parseImportDraftRows,
  validateConfirmTransactionImportRows,
} from "./validation";

import {
  suggestImportTags,
  suggestImportTarget,
} from "./utils/auto-categorize";
import {
  buildImportTagHistory,
  buildImportTargetHistory,
} from "./utils/category-history";

import { decodeUploadedFile } from "./utils/decode-file";

import { splitByCurrency } from "./utils/currency";

import { buildImportConfirmationBatch } from "./utils/confirmation-batch";

import type {
  ConfirmCategorizedImportRowInput,
  ConfirmTransactionImportRowInput,
  ImportDraftRowInput,
} from "./types";

// Kolik posledních transakcí se projde při učení zařazení z historie.
const IMPORT_HISTORY_LIMIT = 3000;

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

/*
 * Cíle, do kterých import vkládá nebo ze kterých vybírá,
 * musí patřit do peněženky (cizí klíč by prošel i s cílem
 * jiné peněženky).
 */
async function requireWalletSavingsGoals(
  tx: Prisma.TransactionClient,
  walletId: string,
  goalIds: readonly string[],
): Promise<void> {
  if (goalIds.length === 0) {
    return;
  }

  const count = await tx.savingsGoal.count({
    where: { id: { in: [...goalIds] }, walletId, deletedAt: null },
  });

  if (count !== goalIds.length) {
    throw new ActionError(
      "Některý cíl spoření už neexistuje. Načti kontrolu importu znovu.",
    );
  }
}

function revalidateImportViews(walletId: string): void {
  revalidatePath(`/${walletId}`);

  revalidatePath(`/${walletId}/transakce`);

  // „layout“ obnoví i detaily cílů pod /sporeni (rozhodnutí 23).
  revalidatePath(`/${walletId}/sporeni`, "layout");

  revalidatePath(`/${walletId}/transakce/pravidelne`);

  revalidatePath(`/${walletId}/rozpocty`);
}

export async function createTransactionImport(
  walletId: string,
  formData: FormData,
) {
  return runAction(async () => {
    // Autor rozpracovaného importu (NEW-8 S4).
    const { userId } = await requireWalletAccess(walletId);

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
     * Řádky v cizí měně se nenahrávají; jejich počet a měny
     * se uloží k importu, aby je kontrola importu oznámila.
     */
    const {
      rows: czkRows,
      skippedCount,
      skippedCurrencies,
    } = splitByCurrency(parsedRows);

    if (czkRows.length === 0) {
      throw new ActionError(
        `Soubor obsahuje jen transakce v cizí měně (${skippedCurrencies.join(", ")}). Aplikace eviduje jen koruny, takže není co importovat.`,
      );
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

    const savingsGoals = await prisma.savingsGoal.findMany({
      where: { walletId, deletedAt: null },
      select: { id: true },
    });

    const savingsGoalIds = savingsGoals.map((goal) => goal.id);

    const activeTags = await prisma.tag.findMany({
      where: { walletId, archivedAt: null },
      select: { id: true },
    });

    /*
     * Učení z historie: kategorie, cíle spoření a štítky, které uživatel
     * dřív dal transakcím se stejnou poznámkou. Stačí posledních několik
     * tisíc transakcí, opakované platby (předplatné, nájem, převod na
     * spořicí účet) jsou mezi nimi vždy.
     */
    const pastTransactions = await prisma.transaction.findMany({
      where: { walletId, note: { not: null } },
      orderBy: { date: "desc" },
      take: IMPORT_HISTORY_LIMIT,
      select: {
        type: true,
        note: true,
        categoryId: true,
        savingsGoalId: true,
        date: true,
        category: { select: { archivedAt: true } },
        tags: { select: { id: true } },
      },
    });

    // Archivovaná kategorie se nenavrhuje, štítky platby ale ano.
    const targetHistory = buildImportTargetHistory(
      pastTransactions.filter(
        (transaction) => !transaction.category?.archivedAt,
      ),
    );

    const tagHistory = buildImportTagHistory(
      pastTransactions.map(({ type, note, tags }) => ({
        type,
        note,
        tagIds: tags.map((tag) => tag.id),
      })),
      new Set(activeTags.map((tag) => tag.id)),
    );

    const suggestRowDefaults = (row: (typeof czkRows)[number]) => {
      const target = suggestImportTarget(
        row,
        categories,
        savingsGoalIds,
        targetHistory,
      );

      return { ...target, tagIds: suggestImportTags(row, target, tagHistory) };
    };

    const importBatch = await prisma.transactionImport.create({
      data: {
        walletId,

        createdById: userId,

        bankId,

        fileName: file.name,

        skippedForeignRows: skippedCount,

        skippedCurrencies,

        rows: {
          create: czkRows.map((row) => ({
            date: dateOnlyToUtcDate(row.date),

            // Výpis může obsahovat částku na víc desetinných míst.
            amount: roundMoneyAmount(row.amount),

            type: row.type,

            note: row.note,

            counterparty: row.counterparty,

            variableSymbol: row.variableSymbol,

            bankRawData: row.rawData ?? {},

            // Návrh kategorie, nebo cíle spoření (vklad/výběr) a štítků.
            ...suggestRowDefaults(row),
          })),
        },
      },
    });

    redirect(`/${walletId}/transakce/import/${importBatch.id}`);
  });
}

export async function confirmTransactionImport(
  walletId: string,
  importId: string,
  rows: ConfirmTransactionImportRowInput[],
) {
  return runAction(async () => {
    // Autor nového záznamu (NEW-8 S4).
    const { userId } = await requireWalletAccess(walletId);

    /*
     * Server nevěří klientskému payloadu,
     * i když klient používá správné TS typy.
     */
    const validatedRows = validateConfirmTransactionImportRows(rows);

    const today = dateToDateOnlyInTimeZone(new Date(), HISTORY_TIME_ZONE);

    await runTransactionWithRetry(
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

        const categorizedRows = validatedRows.filter(
          (row): row is ConfirmCategorizedImportRowInput =>
            !isSavingsImportRow(row),
        );

        const savingsGoalIds = Array.from(
          new Set(
            validatedRows
              .filter(isSavingsImportRow)
              .map((row) => row.savingsGoalId),
          ),
        );

        await requireUsableCategories(
          tx,
          walletId,
          categorizedRows.map((row) => ({
            categoryId: row.categoryId,
            type: row.type,
          })),
        );

        await requireUsableTags(
          tx,
          walletId,
          categorizedRows.flatMap((row) => row.tagIds),
        );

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

        /*
         * Cíle spoření se zamknou, ověří (po zamčení je už nikdo
         * nesmaže) a po vložení se zkontroluje, že výběry z importu
         * nepřevýšily naspořenou částku žádného cíle.
         */
        await withSavingsGoalsBalanceCheck(
          tx,
          walletId,
          savingsGoalIds,
          async () => {
            await requireWalletSavingsGoals(tx, walletId, savingsGoalIds);

            // Autorem importovaných transakcí je ten, kdo import potvrdil.
            await tx.transaction.createMany({
              data: batch.transactions.map((transaction) => ({
                ...transaction,
                createdById: userId,
              })),
            });
          },
        );

        // Jeden dotaz na štítek, ne na transakci.
        for (const [tagId, transactionIds] of batch.transactionIdsByTagId) {
          await tx.tag.update({
            where: { id: tagId },

            data: {
              transactions: { connect: transactionIds.map((id) => ({ id })) },
            },
          });
        }

        if (batch.recurringTransactions.length > 0) {
          await tx.recurringTransaction.createMany({
            data: batch.recurringTransactions.map((plan) => ({
              ...plan,
              createdById: userId,
            })),
          });

          await tx.recurringTransactionOccurrence.createMany({
            data: batch.recurringOccurrences,
          });

          for (const [tagId, recurringIds] of batch.recurringIdsByTagId) {
            await tx.tag.update({
              where: { id: tagId },

              data: {
                recurringTransactions: {
                  connect: recurringIds.map((id) => ({ id })),
                },
              },
            });
          }
        }

        /*
         * Po potvrzení jsou řádky výpisu duplicitní
         * s vytvořenými transakcemi. Hlavička importu
         * zůstává jako záznam, že výpis byl nahrán.
         * Smazány jsou i řádky vyřazené z importu.
         */
        await tx.transactionImportRow.deleteMany({ where: { importId } });
      },
      // Pojistka pro velké výpisy (výchozí limit je 5 s).
      { timeout: IMPORT_CONFIRM_TIMEOUT_MS },
    );

    revalidateImportViews(walletId);

    // Transakce podle parametru nabídnou počáteční zůstatek (WAL-1a).
    redirect(
      `/${walletId}/transakce?${IMPORT_CONFIRMED_QUERY_PARAM}=${IMPORT_CONFIRMED_QUERY_VALUE}`,
    );
  });
}

/**
 * Uloží rozpracovanou kontrolu importu („Dokončit později“): úpravy
 * řádků (datum, částka, poznámka, kategorie, cíl, štítky, opakování)
 * a vyřazené řádky. Import zůstává rozpracovaný v seznamu na stránce
 * Import a po návratu se otevře s uloženými úpravami.
 *
 * Kategorie, štítky a cíle se uloží jen ty, které patří peněžence
 * (ostatní se zahodí). Úplnost a archivované kategorie se kontrolují
 * až při potvrzení importu.
 */
export async function saveTransactionImportDraft(
  walletId: string,
  importId: string,
  rows: ImportDraftRowInput[],
) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    // Klientská data se ověří znovu, TS typy na serveru nic nezaručí.
    const draftRows = parseImportDraftRows(rows);

    const [importBatch, categories, tags, goals] = await Promise.all([
      prisma.transactionImport.findFirst({
        where: { id: importId, walletId },
        select: { status: true, rows: { select: { id: true } } },
      }),
      prisma.category.findMany({ where: { walletId }, select: { id: true } }),
      prisma.tag.findMany({ where: { walletId }, select: { id: true } }),
      prisma.savingsGoal.findMany({
        where: { walletId, deletedAt: null },
        select: { id: true },
      }),
    ]);

    if (!importBatch) {
      throw new ActionError("Import nebyl nalezen.");
    }

    if (importBatch.status !== "pending") {
      throw new ActionError("Import už byl potvrzen nebo zrušen.");
    }

    const rowIds = new Set(importBatch.rows.map((row) => row.id));
    const categoryIds = new Set(categories.map((category) => category.id));
    const tagIds = new Set(tags.map((tag) => tag.id));
    const goalIds = new Set(goals.map((goal) => goal.id));

    const updates = draftRows
      .filter((row) => rowIds.has(row.id))
      .map((row) => {
        const savingsGoalId =
          row.savingsGoalId && goalIds.has(row.savingsGoalId)
            ? row.savingsGoalId
            : null;

        /*
         * updateMany s podmínkou na stav importu: když ho mezitím
         * potvrdí nebo zruší jiné okno, řádky se tiše nezmění
         * (update by spadl na smazaném řádku).
         */
        return prisma.transactionImportRow.updateMany({
          where: { id: row.id, importId, import: { status: "pending" } },
          data: {
            ...(row.date && { date: dateOnlyToUtcDate(row.date) }),
            ...(row.amount !== null && { amount: row.amount }),
            ...(row.type && { type: row.type }),
            note: row.note || null,
            // Řádek do cíle spoření nemá kategorii, štítky ani opakování.
            savingsGoalId,
            categoryId:
              !savingsGoalId &&
              row.categoryId &&
              categoryIds.has(row.categoryId)
                ? row.categoryId
                : null,
            tagIds: savingsGoalId
              ? []
              : row.tagIds.filter((tagId) => tagIds.has(tagId)),
            repeat: savingsGoalId ? "none" : row.repeat,
            excluded: row.excluded,
          },
        });
      });

    // Všechny úpravy najednou: buď se uloží celé, nebo vůbec.
    await prisma.$transaction(updates);

    revalidatePath(`/${walletId}/transakce/import`, "layout");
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

    revalidatePath(`/${walletId}/transakce/import`);
  });
}
