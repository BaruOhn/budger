import { redirect } from "next/navigation";
import { requireUserId } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";

export default async function RootPage() {
  const userId = await requireUserId();

  /*
   * Použijeme naposledy upravenou peněženku.
   * Aktivita uvnitř peněženky nemusí měnit
   * její vlastní updatedAt.
   */
  const userWallet = await prisma.wallet.findFirst({
    where: {
      userId,
    },

    orderBy: {
      updatedAt: "desc",
    },

    select: {
      id: true,
    },
  });

  if (userWallet) {
    redirect(`/${userWallet.id}`);
  }

  redirect("/penezenky");
}
