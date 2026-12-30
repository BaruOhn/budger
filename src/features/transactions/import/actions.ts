"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";

import { requireUsableCategories } from "@/features/categories/usable-categories";
import { withSavingsGoalsBalanceCheck } from "@/features/savings/goal-movements";
import { requireUsableTags } from "@/features/tags/usable-tags";
import { ActionError, runAction } from "@/lib/action-result";
import { roundMoneyAmount } from "@/lib/amount";
import { requireWalletAccess } from "@/lib/auth-utils";
import { dateOnlyToUtcDate, DAY_MS, todayDateOnly } from "@/lib/date-only";
import { prisma } from "@/lib/prisma";
import { runTransactionWithRetry } from "@/lib/prisma-transaction";
import { revalidateWallet } from "@/lib/revalidate";

import {
  IMPORT_CONFIRMED_QUERY_PARAM,
  IMPORT_CONFIRMED_QUERY_VALUE,
  NOTE_MAX_LENGTH,
} from "../constants";
import { buildImportConfirmationBatch } from "./confirmation-batch";
import { readStatement } from "./read-statement";
import { loadRowSuggestions } from "./suggestion-queries";
import type {
  ConfirmCategorizedImportRowInput,
  ConfirmTransactionImportRowInput,
  ImportDraftRowInput,
} from "./types";
import {
  canRepeatImportRow,
  isSavingsImportRow,
  parseImportBankId,
  parseImportDraftRows,
  validateConfirmTransactionImportRows,
} from "./validation";

// Výchozí limit databázové transakce (5 s) velký výpis nestihne.
const IMPORT_CONFIRM_TIMEOUT_MS = 30_000;

// Opuštěný rozpracovaný import starší než tento počet dní při dalším nahrání zrušíme.
const STALE_PENDING_IMPORT_DAYS = 30;

const NOT_FOUND_MESSAGE = "Import nebyl nalezen.";
const NOT_PENDING_MESSAGE = "Import už byl potvrzen nebo zrušen.";

// Hlavičku necháme jako záznam, že výpis byl nahrán; řádky už k ničemu nejsou.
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

// Cizí klíč by prošel i s cílem jiné peněženky, proto peněženku ověřujeme.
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

/**
 * Vrátí názvy cílů, do kterých import zakládá pravidelný vklad. Plán
 * nese název cíle, ostatní cíle proto nenačítáme.
 */
async function findRepeatedDepositGoalNames(
  tx: Prisma.TransactionClient,
  walletId: string,
  rows: readonly ConfirmTransactionImportRowInput[],
): Promise<Map<string, string>> {
  const goalIds = rows
    .filter(isSavingsImportRow)
    .filter((row) => row.repeat !== "none")
    .map((row) => row.savingsGoalId);

  if (goalIds.length === 0) {
    return new Map();
  }

  const goals = await tx.savingsGoal.findMany({
    where: { id: { in: goalIds }, walletId },
    select: { id: true, name: true },
  });

  return new Map(goals.map((goal) => [goal.id, goal.name]));
}

/**
 * Nahraje výpis z banky jako rozpracovaný import a přesměruje na jeho
 * kontrolu.
 *
 * Ke každému řádku navrhneme kategorii (nebo cíl spoření) a štítky podle
 * toho, jak uživatel zařadil starší transakce se stejnou poznámkou.
 *
 * @throws {ActionError} když banku neznáme nebo výpis nejde použít
 *   (viz `readStatement`).
 */
export async function createTransactionImport(
  walletId: string,
  formData: FormData,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const bankId = parseImportBankId(formData.get("bankId"));
    const statement = await readStatement(formData.get("file"), bankId);

    // Opuštěné importy uklízíme líně, při dalším nahrání.
    const staleBefore = new Date(
      Date.now() - STALE_PENDING_IMPORT_DAYS * DAY_MS,
    );

    await prisma.$transaction((tx) =>
      cancelPendingImports(tx, walletId, { createdAt: { lt: staleBefore } }),
    );

    const suggestRowDefaults = await loadRowSuggestions(walletId);

    const importBatch = await prisma.transactionImport.create({
      data: {
        walletId,
        createdById: userId,
        bankId,
        fileName: statement.fileName,
        skippedForeignRows: statement.skippedCount,
        skippedCurrencies: statement.skippedCurrencies,
        rows: {
          create: statement.rows.map((row) => ({
            date: dateOnlyToUtcDate(row.date),
            // Výpis může obsahovat částku na víc desetinných míst.
            amount: roundMoneyAmount(row.amount),
            type: row.type,
            // Stejný limit jako u ručně zadané transakce.
            note: row.note?.trim().slice(0, NOTE_MAX_LENGTH) || null,
            counterparty: row.counterparty,
            ...suggestRowDefaults(row),
          })),
        },
      },
    });

    redirect(`/${walletId}/transakce/import/${importBatch.id}`);
  });
}

/**
 * Uloží zkontrolované řádky importu jako transakce, pohyby spoření,
 * pravidelné platby a vklady a přesměruje na Transakce.
 *
 * Vše vkládáme hromadně v jedné databázové transakci, takže počet
 * dotazů nezávisí na počtu řádků a při chybě neuložíme nic.
 *
 * @throws {ActionError} když import už není rozpracovaný nebo řádky
 *   nejsou platné.
 */
export async function confirmTransactionImport(
  walletId: string,
  importId: string,
  rows: ConfirmTransactionImportRowInput[],
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const validatedRows = validateConfirmTransactionImportRows(rows);
    const today = todayDateOnly();

    await runTransactionWithRetry(
      async (tx) => {
        const importBatch = await tx.transactionImport.findFirst({
          where: { id: importId, walletId },
          select: { status: true, rows: { select: { id: true } } },
        });

        if (!importBatch) {
          throw new ActionError(NOT_FOUND_MESSAGE);
        }

        if (importBatch.status !== "pending") {
          throw new ActionError(NOT_PENDING_MESSAGE);
        }

        /*
         * Import označíme jako potvrzený hned, aby ho souběžný požadavek
         * nepotvrdil podruhé. Při jakékoli další chybě databázová transakce
         * vrátí i tuto změnu.
         */
        const claimResult = await tx.transactionImport.updateMany({
          where: { id: importId, walletId, status: "pending" },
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

        const savingsGoalIds = [
          ...new Set(
            validatedRows
              .filter(isSavingsImportRow)
              .map((row) => row.savingsGoalId),
          ),
        ];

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

        const batch = buildImportConfirmationBatch(validatedRows, {
          walletId,
          today,
          importedAt: new Date(),
          createId: randomUUID,
          savingsGoalNames: await findRepeatedDepositGoalNames(
            tx,
            walletId,
            validatedRows,
          ),
        });

        /*
         * Cíle spoření zamkneme, aby je mezitím nikdo nesmazal, a po vložení
         * ověříme, že výběry z importu nepřevýšily naspořenou částku.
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

        // Řádky (i vyřazené) by teď jen zdvojovaly vytvořené transakce.
        await tx.transactionImportRow.deleteMany({ where: { importId } });
      },
      { timeout: IMPORT_CONFIRM_TIMEOUT_MS },
    );

    revalidateWallet(walletId);

    // Transakce podle parametru nabídnou nastavení počátečního zůstatku.
    redirect(
      `/${walletId}/transakce?${IMPORT_CONFIRMED_QUERY_PARAM}=${IMPORT_CONFIRMED_QUERY_VALUE}`,
    );
  });
}

/**
 * Uloží rozpracovanou kontrolu importu (Dokončit později): úpravy řádků
 * a vyřazené řádky. Po návratu se kontrola otevře s uloženými úpravami.
 *
 * Kategorie, štítky a cíle uložíme jen ty, které patří peněžence,
 * ostatní zahodíme. Úplnost a archivované kategorie kontrolujeme až
 * při potvrzení importu.
 */
export async function saveTransactionImportDraft(
  walletId: string,
  importId: string,
  rows: ImportDraftRowInput[],
) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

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
      throw new ActionError(NOT_FOUND_MESSAGE);
    }

    if (importBatch.status !== "pending") {
      throw new ActionError(NOT_PENDING_MESSAGE);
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
         * Když import mezitím potvrdí nebo zruší jiné okno, podmínka na stav
         * řádky tiše nezmění (`update` by na smazaném řádku spadl).
         */
        return prisma.transactionImportRow.updateMany({
          where: { id: row.id, importId, import: { status: "pending" } },
          data: {
            ...(row.date && { date: dateOnlyToUtcDate(row.date) }),
            ...(row.amount !== null && { amount: row.amount }),
            ...(row.type && { type: row.type }),
            note: row.note || null,
            // Řádek do cíle spoření nemá kategorii ani štítky.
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
            repeat: canRepeatImportRow({ savingsGoalId, type: row.type })
              ? row.repeat
              : "none",
            excluded: row.excluded,
          },
        });
      });

    // Uložíme buď všechny úpravy, nebo žádnou.
    await prisma.$transaction(updates);

    revalidateWallet(walletId);
  });
}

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
      throw new ActionError(NOT_PENDING_MESSAGE);
    }

    revalidateWallet(walletId);
  });
}
