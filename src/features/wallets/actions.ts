"use server";

import { ActionError, runAction } from "@/lib/action-result";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";

import { requireUserId } from "@/lib/auth-utils";

import { ensureUserRecurringTransactionsCurrent } from "../recurring-transactions/ensureUserRecurringTransactionsCurrent";

import { DEFAULT_CATEGORIES } from "../categories/default-categories";

import { DEFAULT_TAGS } from "../tags/default-tags";

import type { CreateWalletInput, UpdateWalletInput } from "./types";

export async function createWallet(data: CreateWalletInput) {
  return runAction(async () => {
    const userId = await requireUserId();

    const name = data.name.trim();

    if (!name) {
      throw new ActionError("Zadejte název peněženky.");
    }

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
          "Zdrojová peněženka nebyla nalezena nebo k ní nemáte přístup.",
        );
      }

      const createdWallet = await tx.wallet.create({
        data: {
          name,

          color: data.color,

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

    revalidatePath("/penezenky");

    return wallet;
  });
}

export async function updateWallet(walletId: string, data: UpdateWalletInput) {
  return runAction(async () => {
    const userId = await requireUserId();

    const wallet = await prisma.wallet.update({
      where: { id: walletId, userId },
      data: { name: data.name, color: data.color },
    });

    revalidatePath("/penezenky");
    return wallet;
  });
}

export async function deleteWallet(walletId: string) {
  return runAction(async () => {
    const userId = await requireUserId();

    await prisma.wallet.delete({ where: { id: walletId, userId } });

    revalidatePath("/penezenky");
  });
}

export async function getWallets() {
  const userId = await requireUserId();

  // Zůstatky musí zahrnovat i dnes splatné pravidelné platby.
  await ensureUserRecurringTransactionsCurrent(userId);

  const wallets = await prisma.wallet.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: { transactions: { select: { amount: true, type: true } } },
  });

  return wallets.map((w) => {
    const balance = w.transactions.reduce((acc, t) => {
      return t.type === "income" ? acc + t.amount : acc - t.amount;
    }, 0);

    return { id: w.id, name: w.name, color: w.color, balance };
  });
}
