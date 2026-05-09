import { redirect } from "next/navigation";
import { requireUserId } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";

export default async function RootPage() {
  // 1. Zjistíme, kdo je přihlášený (pokud není, tvoje utilita ho pravděpodobně už přesměruje na login)
  const userId = await requireUserId();

  // 2. Najdeme poslední aktivní peněženku uživatele (nebo prostě tu první, kterou vytvořil)
  const userWallet = await prisma.wallet.findFirst({
    where: { userId: userId },
    orderBy: { updatedAt: 'desc' } // Vezmeme tu, se kterou naposledy manipuloval
  });

  // 3. Rozhodneme, kam ho pošleme
  if (userWallet) {
    // Má peněženku -> pošleme ho rovnou na její Dashboard
    redirect(`/${userWallet.id}`);
  } else {
    // Nemá peněženku -> pošleme ho na výběr/vytvoření peněženky
    redirect("/penezenky");
  }
}