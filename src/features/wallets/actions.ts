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

export async function createWallet(data: CreateWalletInput) {
  return runAction(async () => {
    const userId = await requireUserId();

    const { name, color } = parseWalletInput(data);

    const openingBalance = parseOpeningBalance(data.openingBalance);

    const wallet = await prisma.$transaction(async (tx) => {
      /*
       * Zdroj načteme ještě před vytvořením
       * nové peněženky. Současně ověříme,
       * že patří přihlášenému uživateli.
       */
      const sourceWallet =
        data.setup.mode === "copy"
          ? await tx.wallet.findFirst({
              where: {
                id: data.setup.sourceWalletId,

                userId,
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

          userId,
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
      where: { id: parseWalletId(walletId), userId },
      data: { name, color, openingBalance },
    });

    if (count === 0) {
      throw new ActionError(WALLET_NOT_FOUND_MESSAGE);
    }

    // Názvy a zůstatky peněženek jsou v menu všech stránek.
    revalidatePath("/", "layout");
  });
}

export async function deleteWallet(walletId: string) {
  return runAction(async () => {
    const userId = await requireUserId();

    const wallet = { id: parseWalletId(walletId), userId };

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
