"use server";

import { ActionError, runAction } from "@/lib/action-result";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth-utils";

import { parseEmail, parseNewPassword } from "@/features/auth/validation";
import { hashPassword, verifyCurrentPassword } from "@/features/auth/password";

import type { UpdateProfileInput } from "./types";

function normalizeNamePart(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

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

    const firstName = normalizeNamePart(input.firstName);

    const lastName = normalizeNamePart(input.lastName);

    if (firstName.length === 0 || firstName.length > 80) {
      throw new ActionError("Zadejte platné jméno.");
    }

    if (lastName.length === 0 || lastName.length > 80) {
      throw new ActionError("Zadejte platné příjmení.");
    }

    const email = parseEmail(input.email);

    const fullName = `${firstName} ${lastName}`;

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
          data: {
            name: fullName,
            email,

            /*
             * Pokud aplikace používá ověřování e-mailu,
             * musí být nová adresa znovu ověřena.
             */
            ...(emailChanged ? { emailVerified: null } : {}),
          },
        });

        /*
         * Staré tokeny nesmí zůstat platné
         * po změně e-mailové adresy.
         */
        if (emailChanged && currentUser.email) {
          // Odkaz pro obnovu hesla mohl odejít na starou adresu.
          await tx.passwordResetToken.deleteMany({ where: { userId } });

          await tx.verificationToken.deleteMany({
            where: { identifier: currentUser.email },
          });
        }
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ActionError("Tuto e-mailovou adresu již používá jiný účet.");
      }

      throw error;
    }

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
        select: { email: true },
      });

      if (!user) {
        throw new ActionError("Uživatel nenalezen.");
      }

      /*
       * BudgetCategoryLimit blokuje odstranění Category,
       * protože categoryId používá onDelete: Restrict.
       */
      await tx.budgetCategoryLimit.deleteMany({
        where: {
          OR: [
            { budget: { wallet: { userId } } },
            { category: { wallet: { userId } } },
          ],
        },
      });

      /*
       * Transaction.category používá onDelete: Restrict.
       */
      await tx.transaction.deleteMany({
        where: {
          OR: [{ wallet: { userId } }, { category: { wallet: { userId } } }],
        },
      });

      /*
       * RecurringTransaction.category používá
       * také onDelete: Restrict.
       */
      await tx.recurringTransaction.deleteMany({
        where: {
          OR: [{ wallet: { userId } }, { category: { wallet: { userId } } }],
        },
      });

      /*
       * VerificationToken nemá v Prisma schématu relaci na User,
       * proto ho databázová kaskáda neodstraní.
       */
      if (user.email) {
        await tx.verificationToken.deleteMany({
          where: { identifier: user.email },
        });
      }

      /*
       * Ostatní navázaná data odstraní nastavené kaskády:
       * účty, sessions, odkazy pro obnovu hesla,
       * peněženky, rozpočty, cíle,
       * importy, konverzace a další.
       */
      await tx.user.delete({ where: { id: userId } });
    });
  });
}
