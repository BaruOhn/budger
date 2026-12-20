"use server";

import { ActionError, runAction } from "@/lib/action-result";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { isUniqueConstraintError } from "@/lib/prisma-errors";
import { requireUserId } from "@/lib/auth-utils";
import { parseAvatarColors, type AvatarColors } from "@/lib/avatar-colors";

import {
  parseEmail,
  parseNewPassword,
  parseOptionalName,
} from "@/features/auth/validation";
import { hashPassword, verifyCurrentPassword } from "@/features/auth/password";
import { deleteWalletBlockingData } from "@/features/wallets/delete-wallet-data";

import type { UpdateProfileInput } from "./types";

function revalidateProfile() {
  revalidatePath("/profil");

  /*
   * Hodí se v případě, že se jméno nebo avatar
   * zobrazují také v navigaci či společném layoutu.
   */
  revalidatePath("/", "layout");
}

export async function updateProfile(input: UpdateProfileInput) {
  return runAction(async () => {
    const userId = await requireUserId();

    // Volitelné jako při registraci (MOD1d); prázdné se uloží jako null.
    const firstName = parseOptionalName(input.firstName, "Jméno");

    const lastName = parseOptionalName(input.lastName, "Příjmení");

    const email = parseEmail(input.email);

    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });

    if (!currentUser) {
      throw new ActionError("Uživatel nenalezen.");
    }

    const emailChanged = currentUser.email !== email;

    /*
     * E-mail slouží k obnově hesla. Kdo by ho bez hesla změnil
     * na svůj, mohl by si přes „Zapomenuté heslo“ převzít účet.
     */
    if (emailChanged) {
      await verifyCurrentPassword(userId, input.currentPassword);
    }

    try {
      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: userId },
          data: { firstName, lastName, email },
        });

        // Odkaz pro obnovu hesla mohl odejít na starou adresu.
        if (emailChanged) {
          await tx.passwordResetToken.deleteMany({ where: { userId } });
        }
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ActionError("Tuto e-mailovou adresu již používá jiný účet.");
      }

      throw error;
    }

    revalidateProfile();
  });
}

/**
 * Uloží barvy avatara (NEW-8 S1); `null` vrátí výchozí avatar.
 * Avatar je i v menu (společný layout), proto obnova celého layoutu.
 */
export async function updateAvatarColors(colors: AvatarColors | null) {
  return runAction(async () => {
    const userId = await requireUserId();

    const parsed = parseAvatarColors(colors);

    await prisma.user.update({
      where: { id: userId },
      data: {
        avatarColor: parsed?.background ?? null,
        avatarTextColor: parsed?.text ?? null,
      },
    });

    revalidateProfile();
  });
}

/**
 * Změní heslo a odhlásí všechna zařízení včetně aktuálního
 * (zvýšením verze session). Klient pak uživatele pošle na přihlášení.
 */
export async function changePassword(
  currentPassword: string,
  newPassword: string,
) {
  return runAction(async () => {
    const userId = await requireUserId();

    await verifyCurrentPassword(userId, currentPassword);

    const password = parseNewPassword(newPassword);

    await prisma.user.update({
      where: { id: userId },
      data: {
        password: await hashPassword(password),
        sessionVersion: { increment: 1 },
      },
    });
  });
}

export async function deleteAccount(currentPassword: string) {
  return runAction(async () => {
    const userId = await requireUserId();

    await verifyCurrentPassword(userId, currentPassword);

    await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { id: true },
      });

      if (!user) {
        throw new ActionError("Uživatel nenalezen.");
      }

      /*
       * Sdílené peněženky, které uživatel vlastní, přejdou na nejdéle
       * připojeného člena (NEW-8, rozhodnutí 31) – ostatním členům
       * data zůstanou. Členství vlastníka se smaže dřív, než se člen
       * stane vlastníkem: databáze nedovolí dva vlastníky ani na chvíli.
       */
      const successors = await tx.walletMember.findMany({
        where: {
          role: "MEMBER",
          wallet: { members: { some: { userId, role: "OWNER" } } },
        },
        orderBy: { joinedAt: "asc" },
        distinct: ["walletId"],
        select: { walletId: true, userId: true },
      });

      for (const successor of successors) {
        await tx.walletMember.delete({
          where: { walletId_userId: { walletId: successor.walletId, userId } },
        });

        await tx.walletMember.update({
          where: { walletId_userId: successor },
          data: { role: "OWNER" },
        });
      }

      /*
       * Zbylé vlastněné peněženky nemají další členy a smažou se.
       * Peněženka není navázaná přímo na uživatele, smazání účtu ji
       * kaskádou neodstraní – maže se výslovně.
       */
      const ownedWallets = {
        members: { some: { userId, role: "OWNER" as const } },
      };

      // Řádky, které by kaskádové mazání zablokovaly (onDelete: Restrict).
      await deleteWalletBlockingData(tx, ownedWallets);

      await tx.wallet.deleteMany({ where: ownedWallets });

      /*
       * Ostatní navázaná data odstraní nastavené kaskády:
       * odkazy pro obnovu hesla, členství, konverzace a další.
       */
      await tx.user.delete({ where: { id: userId } });
    });
  });
}
