// src/features/profile/actions.ts

"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth-utils";

import type {
  UpdateProfileInput,
} from "./types";

const EMAIL_PATTERN =
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeNamePart(
  value: string,
): string {
  return value
    .trim()
    .replace(/\s+/g, " ");
}

function revalidateProfile() {
  revalidatePath("/profil");

  /*
   * Hodí se v případě, že se jméno nebo avatar
   * zobrazují také v navigaci či společném layoutu.
   */
  revalidatePath("/", "layout");
}

export async function updateProfile(
  input: UpdateProfileInput,
) {
  const userId =
    await requireUserId();

  const firstName =
    normalizeNamePart(
      input.firstName,
    );

  const lastName =
    normalizeNamePart(
      input.lastName,
    );

  const email =
    input.email
      .trim()
      .toLowerCase();

  if (
    firstName.length === 0 ||
    firstName.length > 80
  ) {
    throw new Error(
      "Zadejte platné jméno.",
    );
  }

  if (
    lastName.length === 0 ||
    lastName.length > 80
  ) {
    throw new Error(
      "Zadejte platné příjmení.",
    );
  }

  if (
    email.length === 0 ||
    email.length > 254 ||
    !EMAIL_PATTERN.test(email)
  ) {
    throw new Error(
      "Zadejte platnou e-mailovou adresu.",
    );
  }

  const fullName =
    `${firstName} ${lastName}`;

  try {
    await prisma.$transaction(
      async (tx) => {
        const currentUser =
          await tx.user.findUnique({
            where: {
              id: userId,
            },
            select: {
              email: true,
            },
          });

        if (!currentUser) {
          throw new Error(
            "Uživatel nenalezen.",
          );
        }

        const previousEmail =
          currentUser.email
            ?.trim()
            .toLowerCase() ?? null;

        const emailChanged =
          previousEmail !== email;

        await tx.user.update({
          where: {
            id: userId,
          },
          data: {
            name: fullName,
            email,

            /*
             * Pokud aplikace používá ověřování e-mailu,
             * musí být nová adresa znovu ověřena.
             */
            ...(emailChanged
              ? {
                  emailVerified: null,
                }
              : {}),
          },
        });

        /*
         * Staré tokeny nesmí zůstat platné
         * po změně e-mailové adresy.
         */
        if (
          emailChanged &&
          currentUser.email
        ) {
          await tx.passwordResetToken.deleteMany(
            {
              where: {
                email:
                  currentUser.email,
              },
            },
          );

          await tx.verificationToken.deleteMany(
            {
              where: {
                identifier:
                  currentUser.email,
              },
            },
          );
        }
      },
    );
  } catch (error) {
    if (
      error instanceof
        Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new Error(
        "Tuto e-mailovou adresu již používá jiný účet.",
      );
    }

    throw error;
  }

  revalidateProfile();
}

export async function updateAvatar(
  imageUrl: string,
) {
  const userId =
    await requireUserId();

  const normalizedUrl =
    imageUrl.trim();

  if (normalizedUrl) {
    let parsedUrl: URL;

    try {
      parsedUrl = new URL(
        normalizedUrl,
      );
    } catch {
      throw new Error(
        "Zadejte platnou URL adresu obrázku.",
      );
    }

    if (
      parsedUrl.protocol !==
        "https:" &&
      parsedUrl.protocol !== "http:"
    ) {
      throw new Error(
        "Profilový obrázek musí používat adresu HTTP nebo HTTPS.",
      );
    }
  }

  await prisma.user.update({
    where: {
      id: userId,
    },
    data: {
      image:
        normalizedUrl || null,
    },
  });

  revalidateProfile();
}

export async function deleteAccount() {
  const userId =
    await requireUserId();

  await prisma.$transaction(
    async (tx) => {
      const user =
        await tx.user.findUnique({
          where: {
            id: userId,
          },
          select: {
            email: true,
          },
        });

      if (!user) {
        throw new Error(
          "Uživatel nenalezen.",
        );
      }

      /*
       * BudgetCategoryLimit blokuje odstranění Category,
       * protože categoryId používá onDelete: Restrict.
       */
      await tx.budgetCategoryLimit.deleteMany(
        {
          where: {
            OR: [
              {
                budget: {
                  wallet: {
                    userId,
                  },
                },
              },
              {
                category: {
                  wallet: {
                    userId,
                  },
                },
              },
            ],
          },
        },
      );

      /*
       * Transaction.category používá onDelete: Restrict.
       */
      await tx.transaction.deleteMany({
        where: {
          OR: [
            {
              wallet: {
                userId,
              },
            },
            {
              category: {
                wallet: {
                  userId,
                },
              },
            },
          ],
        },
      });

      /*
       * RecurringTransaction.category používá
       * také onDelete: Restrict.
       */
      await tx.recurringTransaction.deleteMany(
        {
          where: {
            OR: [
              {
                wallet: {
                  userId,
                },
              },
              {
                category: {
                  wallet: {
                    userId,
                  },
                },
              },
            ],
          },
        },
      );

      /*
       * Tokeny nemají v Prisma schématu relaci na User,
       * proto je databázová kaskáda neodstraní.
       */
      if (user.email) {
        await tx.passwordResetToken.deleteMany(
          {
            where: {
              email: user.email,
            },
          },
        );

        await tx.verificationToken.deleteMany(
          {
            where: {
              identifier:
                user.email,
            },
          },
        );
      }

      /*
       * Ostatní navázaná data odstraní nastavené kaskády:
       * účty, sessions, peněženky, rozpočty, cíle,
       * importy, konverzace a další.
       */
      await tx.user.delete({
        where: {
          id: userId,
        },
      });
    },
  );
}