"use server";

import {
  revalidatePath,
} from "next/cache";

import { prisma } from "@/lib/prisma";

import {
  requireWalletAccess,
} from "@/lib/auth-utils";

import {
  dateOnlyToUtcDate,
  type DateOnlyString,
} from "@/lib/dateOnly";

import {
  requireHistoryPeriod,
} from "@/lib/history/period";

import type {
  CreateSavingsGoalInput,
  SaveSavingsContributionInput,
  UpdateSavingsGoalInput,
} from "./types";

function normalizeGoalName(
  name: string,
): string {
  const normalized =
    name.trim();

  if (!normalized) {
    throw new Error(
      "Název cíle je povinný.",
    );
  }

  return normalized;
}

function validatePositiveAmount(
  amount: number,
  message: string,
): void {
  if (
    !Number.isFinite(
      amount,
    ) ||
    amount <= 0
  ) {
    throw new Error(
      message,
    );
  }
}

function parseContributionDate(
  value: DateOnlyString,
): Date {
  /*
   * Nejprve ověříme celé kalendářní datum.
   */
  const date =
    dateOnlyToUtcDate(
      value,
    );

  /*
   * Potom ověříme, že měsíc spadá
   * do podporované dvanáctiměsíční historie.
   */
  requireHistoryPeriod(
    value.slice(0, 7),
  );

  return date;
}

function revalidateSavingsViews(
  walletId: string,
): void {
  /*
   * Vklad ovlivní stránku spoření
   * i globální kartu cíle na dashboardu.
   */
  revalidatePath(
    `/${walletId}`,
  );

  revalidatePath(
    `/${walletId}/sporeni`,
  );
}

export async function createSavingsGoal(
  walletId: string,
  data: CreateSavingsGoalInput,
) {
  await requireWalletAccess(
    walletId,
  );

  const name =
    normalizeGoalName(
      data.name,
    );

  validatePositiveAmount(
    data.targetAmount,
    "Cílová částka musí být kladné číslo.",
  );

  let initialContribution:
    | {
        amount: number;
        date: Date;
      }
    | undefined;

  if (
    data.initialContribution
  ) {
    validatePositiveAmount(
      data.initialContribution.amount,
      "Počáteční vklad musí být kladné číslo.",
    );

    initialContribution = {
      amount:
        data.initialContribution.amount,

      date:
        parseContributionDate(
          data.initialContribution.date,
        ),
    };
  }

  const goal =
    await prisma.savingsGoal.create({
      data: {
        walletId,
        name,

        targetAmount:
          data.targetAmount,

        contributions:
          initialContribution
            ? {
                create: [
                  initialContribution,
                ],
              }
            : undefined,
      },
    });

  revalidateSavingsViews(
    walletId,
  );

  return goal;
}

export async function updateSavingsGoal(
  walletId: string,
  goalId: string,
  data: UpdateSavingsGoalInput,
) {
  await requireWalletAccess(
    walletId,
  );

  const name =
    normalizeGoalName(
      data.name,
    );

  validatePositiveAmount(
    data.targetAmount,
    "Cílová částka musí být kladné číslo.",
  );

  const existingGoal =
    await prisma.savingsGoal.findFirst({
      where: {
        id: goalId,
        walletId,
      },

      select: {
        id: true,
      },
    });

  if (!existingGoal) {
    throw new Error(
      "Cíl spoření nebyl nalezen.",
    );
  }

  const goal =
    await prisma.savingsGoal.update({
      where: {
        id:
          existingGoal.id,
      },

      data: {
        name,

        targetAmount:
          data.targetAmount,
      },
    });

  revalidateSavingsViews(
    walletId,
  );

  return goal;
}

export async function deleteSavingsGoal(
  walletId: string,
  goalId: string,
) {
  await requireWalletAccess(
    walletId,
  );

  const result =
    await prisma.savingsGoal.deleteMany({
      where: {
        id: goalId,
        walletId,
      },
    });

  if (
    result.count === 0
  ) {
    throw new Error(
      "Cíl spoření nebyl nalezen.",
    );
  }

  revalidateSavingsViews(
    walletId,
  );
}

export async function createContribution(
  walletId: string,
  goalId: string,
  data: SaveSavingsContributionInput,
) {
  await requireWalletAccess(
    walletId,
  );

  validatePositiveAmount(
    data.amount,
    "Částka vkladu musí být kladné číslo.",
  );

  const date =
    parseContributionDate(
      data.date,
    );

  const goal =
    await prisma.savingsGoal.findFirst({
      where: {
        id: goalId,
        walletId,
      },

      select: {
        id: true,
      },
    });

  if (!goal) {
    throw new Error(
      "Cíl nebyl nalezen.",
    );
  }

  const contribution =
    await prisma.savingsContribution.create({
      data: {
        savingsGoalId:
          goal.id,

        amount:
          data.amount,

        date,
      },
    });

  revalidateSavingsViews(
    walletId,
  );

  return contribution;
}

export async function updateContribution(
  walletId: string,
  contributionId: string,
  data: SaveSavingsContributionInput,
) {
  await requireWalletAccess(
    walletId,
  );

  validatePositiveAmount(
    data.amount,
    "Částka vkladu musí být kladné číslo.",
  );

  const date =
    parseContributionDate(
      data.date,
    );

  const contribution =
    await prisma.savingsContribution.findFirst({
      where: {
        id:
          contributionId,

        savingsGoal: {
          walletId,
        },
      },

      select: {
        id: true,
      },
    });

  if (!contribution) {
    throw new Error(
      "Vklad nebyl nalezen nebo k němu nemáte přístup.",
    );
  }

  const updatedContribution =
    await prisma.savingsContribution.update({
      where: {
        id:
          contribution.id,
      },

      data: {
        amount:
          data.amount,

        date,
      },
    });

  revalidateSavingsViews(
    walletId,
  );

  return updatedContribution;
}

export async function deleteContribution(
  walletId: string,
  contributionId: string,
) {
  await requireWalletAccess(
    walletId,
  );

  const contribution =
    await prisma.savingsContribution.findFirst({
      where: {
        id:
          contributionId,

        savingsGoal: {
          walletId,
        },
      },

      select: {
        id: true,
      },
    });

  if (!contribution) {
    throw new Error(
      "Vklad nebyl nalezen nebo k němu nemáte přístup.",
    );
  }

  await prisma.savingsContribution.delete({
    where: {
      id:
        contribution.id,
    },
  });

  revalidateSavingsViews(
    walletId,
  );
}