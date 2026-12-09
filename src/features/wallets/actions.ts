"use server";

import { ActionError, runAction } from "@/lib/action-result";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";

import { requireUserId } from "@/lib/auth-utils";

import { DEFAULT_CATEGORIES } from "../categories/default-categories";

import { DEFAULT_TAGS } from "../tags/default-tags";

import type { CreateWalletInput, UpdateWalletInput } from "./types";

import { deleteWalletBlockingData } from "./deleteWalletData";

import { parseOpeningBalance, parseWalletInput } from "./validation";

import { openingBalanceForBankBalance, sumWalletBalances } from "./balance";

import { isSignedMoneyAmount } from "@/lib/amount";

import { toNumber } from "@/lib/decimal";

/*
 * Cizí peněženka vrací stejnou hlášku jako neexistující, aby nešlo
 * zkoušením ID zjistit, které peněženky existují.
 */
const WALLET_NOT_FOUND_MESSAGE = "Peněženka nebyla nalezena.";

// Jiná hodnota než řetězec by v dotazu Prismy skončila obecnou chybou.
function parseWalletId(value: unknown): string {
  if (typeof value !== "string" || !value) {
    throw new ActionError(WALLET_NOT_FOUND_MESSAGE);
  }

  return value;
}

/*
 * Podmínka „peněženka, které je uživatel vlastníkem“ (NEW-8). Název,
 * barvu, počáteční zůstatek a smazání smí měnit jen vlastník
 * (rozhodnutí 31); cizí i sdílená peněženka člena se chová jako
 * nenalezená.
 */
const ownedBy = (userId: string) => ({
  members: { some: { userId, role: "OWNER" as const } },
});

export async function createWallet(data: CreateWalletInput) {
  return runAction(async () => {
    const userId = await requireUserId();

    const { name, color } = parseWalletInput(data);

    const openingBalance = parseOpeningBalance(data.openingBalance);

    const wallet = await prisma.$transaction(async (tx) => {
      /*
       * Zdroj načteme ještě před vytvořením
       * nové peněženky. Současně ověříme,
       * že k ní má přihlášený uživatel přístup
       * (vlastní i sdílená, NEW-8).
       */
      const sourceWallet =
        data.setup.mode === "copy"
          ? await tx.wallet.findFirst({
              where: {
                id: data.setup.sourceWalletId,

                members: { some: { userId } },
              },

              select: {
                id: true,

                categories: {
                  where: { archivedAt: null },

                  orderBy: [{ type: "asc" }, { name: "asc" }],

                  select: {
                    name: true,

                    icon: true,

                    type: true,

                    color: true,
                  },
                },

                tags: {
                  where: { archivedAt: null },

                  orderBy: { name: "asc" },

                  select: {
                    name: true,

                    color: true,
                  },
                },
              },
            })
          : null;

      if (data.setup.mode === "copy" && !sourceWallet) {
        throw new ActionError(
          "Zdrojová peněženka nebyla nalezena nebo k ní nemáš přístup.",
        );
      }

      const createdWallet = await tx.wallet.create({
        data: {
          name,

          color,

          openingBalance,

          // Kdo peněženku založí, je její vlastník (NEW-8).
          members: { create: { userId, role: "OWNER" } },
        },
      });

      if (data.setup.mode === "defaults") {
        await tx.category.createMany({
          data: DEFAULT_CATEGORIES.map((category) => ({
            ...category,

            walletId: createdWallet.id,
          })),
        });

        await tx.tag.createMany({
          data: DEFAULT_TAGS.map(
            ({
              name: tagName,

              color: tagColor,
            }) => ({
              name: tagName,

              color: tagColor,

              walletId: createdWallet.id,
            }),
          ),
        });
      }

      if (data.setup.mode === "copy" && sourceWallet) {
        if (sourceWallet.categories.length > 0) {
          await tx.category.createMany({
            data: sourceWallet.categories.map((category) => ({
              name: category.name,

              icon: category.icon,

              type: category.type,

              color: category.color,

              walletId: createdWallet.id,
            })),
          });
        }

        if (sourceWallet.tags.length > 0) {
          await tx.tag.createMany({
            data: sourceWallet.tags.map((tag) => ({
              name: tag.name,

              color: tag.color,

              walletId: createdWallet.id,
            })),
          });
        }
      }

      /*
       * Režim "empty" nevytváří
       * žádné kategorie ani štítky.
       */
      return createdWallet;
    });

    // Názvy a zůstatky peněženek jsou v menu všech stránek.
    revalidatePath("/", "layout");

    /*
     * Klientovi jen ID: řádek obsahuje částku typu Decimal, kterou
     * server action do prohlížeče neposílá.
     */
    return { id: wallet.id };
  });
}

export async function updateWallet(walletId: string, data: UpdateWalletInput) {
  return runAction(async () => {
    const userId = await requireUserId();

    const { name, color } = parseWalletInput(data);

    const openingBalance = parseOpeningBalance(data.openingBalance);

    /*
     * updateMany místo update: když peněženka neexistuje nebo patří
     * někomu jinému, update vyhodí chybu Prismy a uživatel by viděl jen
     * obecnou hlášku. updateMany vrátí počet změněných řádků.
     */
    const { count } = await prisma.wallet.updateMany({
      where: { id: parseWalletId(walletId), ...ownedBy(userId) },
      data: { name, color, openingBalance },
    });

    if (count === 0) {
      throw new ActionError(WALLET_NOT_FOUND_MESSAGE);
    }

    // Názvy a zůstatky peněženek jsou v menu všech stránek.
    revalidatePath("/", "layout");
  });
}

/**
 * Nastaví počáteční zůstatek tak, aby zůstatek peněženky odpovídal
 * zůstatku účtu v bance (WAL-1a) – nabízí se po importu výpisu do
 * peněženky bez počátečního zůstatku. Počítá se ze všech zapsaných
 * transakcí stejně jako zůstatek v menu (vklady do spoření ho snižují).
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

    // Přístup: přihlášený uživatel musí být vlastníkem peněženky.
    const wallet = await prisma.wallet.findFirst({
      where: { id, ...ownedBy(userId) },
      select: { id: true },
    });

    if (!wallet) {
      throw new ActionError(WALLET_NOT_FOUND_MESSAGE);
    }

    const totals = await prisma.transaction.groupBy({
      by: ["type"],
      where: { walletId: id },
      _sum: { amount: true },
    });

    // Zůstatek ze samotných transakcí (bez počátečního zůstatku).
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

    // Výsledek se musí vejít do sloupce Decimal(12,2).
    if (!isSignedMoneyAmount(openingBalance)) {
      throw new ActionError(
        "Počáteční zůstatek by vyšel mimo povolený rozsah.",
      );
    }

    await prisma.wallet.update({ where: { id }, data: { openingBalance } });

    // Zůstatky peněženek jsou v menu všech stránek.
    revalidatePath("/", "layout");

    return { openingBalance };
  });
}

export async function deleteWallet(walletId: string) {
  return runAction(async () => {
    const userId = await requireUserId();

    const wallet = { id: parseWalletId(walletId), ...ownedBy(userId) };

    /*
     * V jedné transakci: buď se smaže peněženka se vším, nebo nic.
     * Bez ní by při chybě zůstala peněženka bez transakcí.
     */
    await prisma.$transaction(async (tx) => {
      await deleteWalletBlockingData(tx, wallet);

      const { count } = await tx.wallet.deleteMany({ where: wallet });

      if (count === 0) {
        throw new ActionError(WALLET_NOT_FOUND_MESSAGE);
      }
    });

    // Názvy a zůstatky peněženek jsou v menu všech stránek.
    revalidatePath("/", "layout");
  });
}
