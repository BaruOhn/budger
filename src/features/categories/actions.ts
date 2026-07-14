// src/features/categories/actions.ts

"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";

import {
  CategoryType,
} from "./types";

import {
  CategoryIconId,
  isCategoryIconId,
} from "./category-icon-preset";

export interface CategoryInput {
  name: string;
  type: CategoryType;
  icon: CategoryIconId;
  color: string;
}

const HEX_COLOR_PATTERN =
  /^#[0-9a-f]{6}$/i;

function validateCategoryInput(
  data: CategoryInput,
): CategoryInput {
  const name = data.name.trim();

  if (
    name.length === 0 ||
    name.length > 80
  ) {
    throw new Error(
      "Neplatný název kategorie.",
    );
  }

  if (
    data.type !== "income" &&
    data.type !== "expense"
  ) {
    throw new Error(
      "Neplatný typ kategorie.",
    );
  }

  if (
    !isCategoryIconId(data.icon)
  ) {
    throw new Error(
      "Neplatná ikona kategorie.",
    );
  }

  if (
    !HEX_COLOR_PATTERN.test(
      data.color,
    )
  ) {
    throw new Error(
      "Neplatná barva kategorie.",
    );
  }

  return {
    ...data,
    name,
    color:
      data.color.toUpperCase(),
  };
}

export async function createCategory(
  walletId: string,
  input: CategoryInput,
) {
  await requireWalletAccess(
    walletId,
  );

  const data =
    validateCategoryInput(input);

  await prisma.category.create({
    data: {
      ...data,
      walletId,
    },
  });

  revalidatePath(
    `/${walletId}/kategorie`,
  );
  revalidatePath(
    `/${walletId}/transakce`,
  );
}

export async function updateCategory(
  walletId: string,
  categoryId: string,
  input: CategoryInput,
) {
  await requireWalletAccess(
    walletId,
  );

  const data =
    validateCategoryInput(input);

  await prisma.category.update({
    where: {
      id: categoryId,
      walletId,
    },
    data,
  });

  revalidatePath(
    `/${walletId}/kategorie`,
  );
  revalidatePath(
    `/${walletId}/transakce`,
  );
}

export async function deleteCategory(walletId: string, categoryId: string) {
  await requireWalletAccess(walletId);

  await prisma.category.delete({
    where: { id: categoryId, walletId },
  });

  revalidatePath(`/${walletId}/kategorie`);
  revalidatePath(`/${walletId}/transakce`);
}