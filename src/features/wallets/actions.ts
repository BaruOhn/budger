"use server";

import { revalidatePath } from "next/cache";

import { ActionError, runAction } from "@/lib/action-result";
import { isSignedMoneyAmount } from "@/lib/amount";
import { requireUserId } from "@/lib/auth-utils";
import { toNumber } from "@/lib/decimal";
import { prisma } from "@/lib/prisma";

import { DEFAULT_CATEGORIES } from "../categories/default-categories";
import { DEFAULT_TAGS } from "../tags/default-tags";
import { openingBalanceForBankBalance, sumWalletBalances } from "./balance";
import { deleteWalletBlockingData } from "./delete-wallet-data";
import {
  ownedBy,
  requireWalletOwner,
  WALLET_NOT_FOUND_MESSAGE,
} from "./ownership";
import type { CreateWalletInput, UpdateWalletInput } from "./types";
import {
  parseOpeningBalance,
  parseWalletInput,
  parseWalletSetup,
} from "./validation";

// Jiná hodnota než řetězec by v dotazu Prismy skončila obecnou chybou.
function parseWalletId(value: unknown): string {
  if (typeof value !== "string" || !value) {
    throw new ActionError(WALLET_NOT_FOUND_MESSAGE);
  }

  return value;
}

export async function createWallet(data: CreateWalletInput) {
  return runAction(async () => {
    const userId = await requireUserId();
    const { name, color } = parseWalletInput(data);
    const openingBalance = parseOpeningBalance(data.openingBalance);
    const setup = parseWalletSetup(data.setup);

    const wallet = await prisma.$transaction(async (tx) => {
      // Kopírovat jde i ze sdílené peněženky, proto stačí členství.
      const sourceWallet =
        setup.mode === "copy"
          ? await tx.wallet.findFirst({
              where: {
                id: setup.sourceWalletId,
                members: { some: { userId } },
              },
              select: {
                categories: {
                  where: { archivedAt: null },
                  orderBy: [{ type: "asc" }, { name: "asc" }],
                  select: { name: true, icon: true, type: true, color: true },
                },
                tags: {
                  where: { archivedAt: null },
                  orderBy: { name: "asc" },
                  select: { name: true, color: true },
                },
              },
            })
          : null;

      if (setup.mode === "copy" && !sourceWallet) {
        throw new ActionError(
          "Zdrojová peněženka nebyla nalezena nebo k ní nemáš přístup.",
        );
      }

      const createdWallet = await tx.wallet.create({
        data: {
          name,
          color,
          openingBalance,
          members: { create: { userId, role: "OWNER" } },
        },
        select: { id: true },
      });

      const categories =
        setup.mode === "defaults"
          ? DEFAULT_CATEGORIES
          : (sourceWallet?.categories ?? []);

      const tags =
        setup.mode === "defaults" ? DEFAULT_TAGS : (sourceWallet?.tags ?? []);

      if (categories.length > 0) {
        await tx.category.createMany({
          data: categories.map(({ name, icon, type, color }) => ({
            name,
            icon,
            type,
            color,
            walletId: createdWallet.id,
          })),
        });
      }

      if (tags.length > 0) {
        await tx.tag.createMany({
          data: tags.map(({ name, color }) => ({
            name,
            color,
            walletId: createdWallet.id,
          })),
        });
      }

      return createdWallet;
    });

    // Názvy a zůstatky peněženek jsou v menu všech stránek.
    revalidatePath("/", "layout");

    return { id: wallet.id };
  });
}

export async function updateWallet(walletId: string, data: UpdateWalletInput) {
  return runAction(async () => {
    const userId = await requireUserId();
    const id = parseWalletId(walletId);
    const { name, color } = parseWalletInput(data);

    // Členovi sdílené peněženky vysvětlíme, proč změnu udělat nemůže.
    await requireWalletOwner(id);

    const openingBalance = parseOpeningBalance(data.openingBalance);

    /*
     * Podmínka na vlastníka platí i při souběžném předání vlastnictví;
     * `updateMany` pak místo chyby Prismy vrátí nulový počet.
     */
    const { count } = await prisma.wallet.updateMany({
      where: { id, ...ownedBy(userId) },
      data: { name, color, openingBalance },
    });

    if (count === 0) {
      throw new ActionError(WALLET_NOT_FOUND_MESSAGE);
    }

    revalidatePath("/", "layout");
  });
}

/**
 * Nastaví počáteční zůstatek tak, aby zůstatek peněženky odpovídal
 * zůstatku účtu v bance. Aplikace ho nabízí po importu výpisu do
 * peněženky bez počátečního zůstatku.
 *
 * Transakce sčítáme stejně jako zůstatek v menu, takže ho snižují
 * i vklady do spoření.
 */
export async function setOpeningBalanceFromBankBalance(
  walletId: string,
  bankBalance: number,
) {
  return runAction(async () => {
    const userId = await requireUserId();

    if (!isSignedMoneyAmount(bankBalance)) {
      throw new ActionError("Zadej platný zůstatek na účtu, např. 12500.");
    }

    const id = parseWalletId(walletId);
    await requireWalletOwner(id);

    const totals = await prisma.transaction.groupBy({
      by: ["type"],
      where: { walletId: id },
      _sum: { amount: true },
    });

    const transactionsBalance =
      sumWalletBalances(
        totals.map((row) => ({
          walletId: id,
          type: row.type,
          amount: toNumber(row._sum.amount),
        })),
      ).get(id) ?? 0;

    const openingBalance = openingBalanceForBankBalance(
      bankBalance,
      transactionsBalance,
    );

    // Výsledek se musí vejít do sloupce `Decimal(12,2)`.
    if (!isSignedMoneyAmount(openingBalance)) {
      throw new ActionError(
        "Počáteční zůstatek by vyšel mimo povolený rozsah.",
      );
    }

    const { count } = await prisma.wallet.updateMany({
      where: { id, ...ownedBy(userId) },
      data: { openingBalance },
    });

    if (count === 0) {
      throw new ActionError(WALLET_NOT_FOUND_MESSAGE);
    }

    revalidatePath("/", "layout");

    return { openingBalance };
  });
}

export async function deleteWallet(walletId: string) {
  return runAction(async () => {
    const userId = await requireUserId();
    const id = parseWalletId(walletId);
    await requireWalletOwner(id);

    const wallet = { id, ...ownedBy(userId) };

    // Při chybě nesmí zůstat peněženka bez transakcí.
    await prisma.$transaction(async (tx) => {
      await deleteWalletBlockingData(tx, wallet);

      const { count } = await tx.wallet.deleteMany({ where: wallet });

      if (count === 0) {
        throw new ActionError(WALLET_NOT_FOUND_MESSAGE);
      }
    });

    revalidatePath("/", "layout");
  });
}
