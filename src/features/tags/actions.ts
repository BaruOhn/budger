"use server";

import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { revalidatePath } from "next/cache";

export async function createTag(walletId: string, data: { name: string; color: string }) {
  await requireWalletAccess(walletId);

  await prisma.tag.create({
    data: {
      name: data.name,
      color: data.color,
      walletId,
    },
  });

  revalidatePath(`/${walletId}/stitky`);
  revalidatePath(`/${walletId}/transakce`); // Štítky se zobrazují i v modálu transakcí
}

export async function updateTag(walletId: string, tagId: string, data: { name: string; color: string }) {
  await requireWalletAccess(walletId);

  await prisma.tag.update({
    where: { id: tagId, walletId },
    data: {
      name: data.name,
      color: data.color,
    },
  });

  revalidatePath(`/${walletId}/stitky`);
  revalidatePath(`/${walletId}/transakce`);
}

export async function deleteTag(walletId: string, tagId: string) {
  await requireWalletAccess(walletId);

  await prisma.tag.delete({
    where: { id: tagId, walletId },
  });

  revalidatePath(`/${walletId}/stitky`);
  revalidatePath(`/${walletId}/transakce`);
}