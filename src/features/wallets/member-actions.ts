"use server";

import { revalidatePath } from "next/cache";

import type { Prisma } from "@prisma/client";

import { ActionError, runAction } from "@/lib/action-result";
import { findWalletAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";

import { requireWalletOwner, WALLET_NOT_FOUND_MESSAGE } from "./ownership";

/*
 * Správa členů sdílené peněženky (NEW-8 S2b, rozhodnutí 31): vlastník
 * odebírá členy a předává vlastnictví, člen může peněženku opustit.
 */

const MEMBER_NOT_FOUND_MESSAGE = "Tento člen už v peněžence není.";

function parseId(value: unknown, message: string): string {
  if (typeof value !== "string" || !value) {
    throw new ActionError(message);
  }

  return value;
}

/*
 * Odchod z peněženky: smaže členství i soukromé konverzace s asistentem
 * v této peněžence – po odchodu by k nim stejně neměl přístup. Data,
 * která člen zapsal (transakce, rozpočty…), patří peněžence a zůstávají.
 */
async function removeMembership(
  tx: Prisma.TransactionClient,
  walletId: string,
  userId: string,
) {
  await tx.assistantConversation.deleteMany({ where: { walletId, userId } });

  const { count } = await tx.walletMember.deleteMany({
    where: { walletId, userId, role: "MEMBER" },
  });

  if (count === 0) {
    throw new ActionError(MEMBER_NOT_FOUND_MESSAGE);
  }
}

/**
 * Vlastník odebere člena. Sám sebe odebrat nemůže – peněženka by
 * zůstala bez vlastníka (nejdřív předá vlastnictví, pak odejde).
 */
export async function removeWalletMember(walletId: string, memberId: string) {
  return runAction(async () => {
    const id = parseId(walletId, WALLET_NOT_FOUND_MESSAGE);
    const targetId = parseId(memberId, MEMBER_NOT_FOUND_MESSAGE);

    const { userId } = await requireWalletOwner(id);

    if (targetId === userId) {
      throw new ActionError(
        "Vlastník se nemůže odebrat. Nejdřív předej vlastnictví jinému členovi.",
      );
    }

    await prisma.$transaction((tx) => removeMembership(tx, id, targetId));

    revalidatePath(`/${id}/nastaveni/clenove`);
  });
}

/**
 * Člen opustí sdílenou peněženku. Vlastník ji opustit nemůže, dokud
 * vlastnictví nepředá – jinak by peněženka zůstala bez vlastníka.
 */
export async function leaveWallet(walletId: string) {
  return runAction(async () => {
    const id = parseId(walletId, WALLET_NOT_FOUND_MESSAGE);

    const access = await findWalletAccess(id);

    if (!access) {
      throw new ActionError(WALLET_NOT_FOUND_MESSAGE);
    }

    if (access.role === "OWNER") {
      throw new ActionError(
        "Vlastník nemůže peněženku opustit. Nejdřív předej vlastnictví jinému členovi.",
      );
    }

    await prisma.$transaction((tx) => removeMembership(tx, id, access.userId));

    // Peněženka zmizí z přepínače na všech stránkách.
    revalidatePath("/", "layout");
  });
}

/**
 * Vlastník předá vlastnictví jinému členovi a sám se stane členem.
 * V jedné transakci: nejdřív se vlastník změní na člena, pak člen na
 * vlastníka – databáze (částečný unikátní index) nedovolí dva vlastníky
 * ani na okamžik.
 */
export async function transferWalletOwnership(
  walletId: string,
  newOwnerId: string,
) {
  return runAction(async () => {
    const id = parseId(walletId, WALLET_NOT_FOUND_MESSAGE);
    const targetId = parseId(newOwnerId, MEMBER_NOT_FOUND_MESSAGE);

    const { userId } = await requireWalletOwner(id);

    if (targetId === userId) {
      throw new ActionError("Peněženku už vlastníš.");
    }

    await prisma.$transaction(async (tx) => {
      // Podmínka na roli hlídá souběžné předání z jiného okna.
      const demoted = await tx.walletMember.updateMany({
        where: { walletId: id, userId, role: "OWNER" },
        data: { role: "MEMBER" },
      });

      if (demoted.count === 0) {
        throw new ActionError("Peněženku už nevlastníš.");
      }

      const promoted = await tx.walletMember.updateMany({
        where: { walletId: id, userId: targetId, role: "MEMBER" },
        data: { role: "OWNER" },
      });

      if (promoted.count === 0) {
        throw new ActionError(MEMBER_NOT_FOUND_MESSAGE);
      }
    });

    revalidatePath("/", "layout");
  });
}
