"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";

import { ActionError, runAction } from "@/lib/action-result";
import { findWalletAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";

import {
  OWNER_ONLY_MESSAGE,
  requireWalletOwner,
  WALLET_NOT_FOUND_MESSAGE,
} from "./ownership";

const MEMBER_NOT_FOUND_MESSAGE = "Tento člen už v peněžence není.";

function parseId(value: unknown, message: string): string {
  if (typeof value !== "string" || !value) {
    throw new ActionError(message);
  }

  return value;
}

/*
 * Konverzace s asistentem jsou soukromé a po odchodu by k nim člen
 * stejně neměl přístup, proto je smažeme. Transakce, rozpočty a další
 * záznamy patří peněžence a zůstávají.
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
 * Odebere člena z peněženky. Smí to jen vlastník a sám sebe odebrat
 * nemůže, aby peněženka nezůstala bez vlastníka.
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

    await prisma.$transaction(async (tx) => {
      // Vlastnictví mohl mezitím předat v jiném okně.
      const stillOwner = await tx.walletMember.count({
        where: { walletId: id, userId, role: "OWNER" },
      });

      if (stillOwner === 0) {
        throw new ActionError(OWNER_ONLY_MESSAGE);
      }

      await removeMembership(tx, id, targetId);
    });

    revalidatePath(`/${id}/nastaveni/clenove`);
  });
}

/**
 * Odebere přihlášeného člena ze sdílené peněženky. Vlastník musí
 * nejdřív předat vlastnictví, jinak by peněženka zůstala bez vlastníka.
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
 * Předá vlastnictví jinému členovi, dosavadní vlastník se stane členem.
 *
 * Nejdřív vlastníka změníme na člena a teprve pak člena na vlastníka (databáze nedovolí dva vlastníky).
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
      // Podmínka na roli zachytí souběžné předání z jiného okna.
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
