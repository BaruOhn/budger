// src/features/transactions/import/actions.ts

"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { getParser } from "./parsers";
import type { ImportBankId } from "../constants";
import { revalidatePath } from "next/cache";
import { decodeUploadedFile } from "./utils/decodeFile";
import { autoCategorizeImportRow } from "./utils/autoCategorize";
import { dateOnlyToUtcDate } from "./utils/dateOnly";

export async function createTransactionImport(
    walletId: string,
    formData: FormData
) {
    await requireWalletAccess(walletId);

    const bankId = formData.get("bankId") as ImportBankId | null;
    const file = formData.get("file");

    if (!bankId) {
        throw new Error("Vyberte banku.");
    }

    if (!(file instanceof File)) {
        throw new Error("Soubor nebyl nahrán.");
    }

    const text = await decodeUploadedFile(file);
    const parser = getParser(bankId);
    const parsedRows = parser.parse(text);

    if (parsedRows.length === 0) {
        throw new Error("Soubor neobsahuje žádné transakce.");
    }

    const categories = await prisma.category.findMany({
        where: {
            walletId,
        },
        select: {
            id: true,
            name: true,
            type: true,
        },
    });

    const importBatch = await prisma.transactionImport.create({
        data: {
            walletId,
            bankId,
            fileName: file.name,
            rows: {
                create: parsedRows.map((row) => ({
                    date: dateOnlyToUtcDate(row.date),
                    amount: row.amount,
                    type: row.type,
                    note: row.note,
                    counterparty: row.counterparty,
                    variableSymbol: row.variableSymbol,
                    bankRawData: row.rawData ?? {},
                    categoryId: autoCategorizeImportRow(
                        row,
                        categories,
                    ),
                })),
            },
        },
    });

    redirect(`/${walletId}/import/${importBatch.id}`);
}

export async function confirmTransactionImport(
    walletId: string,
    importId: string,
    rows: {
        id: string;
        amount: number;
        type: "income" | "expense";
        date: string;
        note?: string;
        categoryId: string;
        tagIds: string[];
        repeat: "none" | "weekly" | "monthly" | "yearly";
    }[]
) {
    await requireWalletAccess(walletId);

    const importBatch = await prisma.transactionImport.findFirst({
        where: {
            id: importId,
            walletId,
            status: "pending",
        },
        include: {
            rows: true,
        },
    });

    if (!importBatch) {
        throw new Error("Import nebyl nalezen nebo už byl potvrzen.");
    }

    await prisma.$transaction(async (tx) => {
        for (const row of rows) {
            const date = dateOnlyToUtcDate(row.date);

            await tx.transaction.create({
                data: {
                    walletId,
                    amount: Math.abs(row.amount),
                    type: row.type,
                    date,
                    note: row.note,
                    categoryId: row.categoryId,
                    tags:
                        row.tagIds.length > 0
                            ? {
                                connect: row.tagIds.map(
                                    (id) => ({ id }),
                                ),
                            }
                            : undefined,
                },
            });

            if (row.repeat !== "none") {
                await tx.recurringTransaction.create({
                    data: {
                        walletId,
                        name:
                            row.note ||
                            "Opakovaná transakce",
                        amount: Math.abs(row.amount),
                        type: row.type,
                        frequency: row.repeat,
                        nextDate: date,
                        categoryId: row.categoryId,
                    },
                });
            }
        }

        await tx.transactionImport.update({
            where: {
                id: importId,
            },
            data: {
                status: "confirmed",
            },
        });
    });

    revalidatePath(`/${walletId}/transakce`);
    redirect(`/${walletId}/transakce`);
}