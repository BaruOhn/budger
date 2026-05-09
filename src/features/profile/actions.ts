"use server";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth-utils";
import { revalidatePath } from "next/cache";

export async function updateProfile(data: { firstName: string; lastName: string; email: string; currency: string }) {
  const userId = await requireUserId();
  
  const fullName = `${data.firstName} ${data.lastName}`.trim();

  await prisma.user.update({
    where: { id: userId },
    data: {
      name: fullName,
      email: data.email,
      // currency: data.currency -> pro uložení měny přidej sloupec do schema.prisma a odkomentuj
    }
  });

  revalidatePath("/profil");
}

export async function updateAvatar(imageUrl: string) {
  const userId = await requireUserId();
  await prisma.user.update({
    where: { id: userId },
    data: { image: imageUrl }
  });
  revalidatePath("/profil");
}

export async function deleteAccount() {
  const userId = await requireUserId();
  // Smaže uživatele a kaskádovitě všechna jeho data (peněženky, transakce atd.)
  await prisma.user.delete({
    where: { id: userId }
  });
  // Zde bys ideálně ještě zavolala signOut() z next-auth, 
  // ale přesměrování smazaného sessionu většinou stačí (vyhodí ho to na login).
}