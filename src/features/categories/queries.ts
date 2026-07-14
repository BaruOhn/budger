// src/features/categories/queries.ts

import { prisma } from "@/lib/prisma";
import {
  requireWalletAccess,
} from "@/lib/auth-utils";

import type {
  CategoriesPageData,
  Category,
  CategoryType,
} from "./types";

import {
  parseCategoryIconId,
} from "./category-icon-preset";

function parseCategoryType(
  value: string,
): CategoryType {
  if (
    value === "income" ||
    value === "expense"
  ) {
    return value;
  }

  throw new Error(
    `Neplatný typ kategorie: ${value}`,
  );
}

export async function getCategoriesPageData(
  walletId: string,
): Promise<CategoriesPageData> {
  await requireWalletAccess(walletId);

  const records =
    await prisma.category.findMany({
      where: {
        walletId,
      },
      orderBy: {
        name: "asc",
      },
    });

  const categories: Category[] =
    records.map((record) => {
      const type =
        parseCategoryType(
          record.type,
        );

      return {
        id: record.id,
        name: record.name,
        type,
        color: record.color,
        icon: parseCategoryIconId(
          record.icon,
          type,
        ),
      };
    });

  return {
    expense: categories.filter(
      (category) =>
        category.type ===
        "expense",
    ),
    income: categories.filter(
      (category) =>
        category.type ===
        "income",
    ),
  };
}