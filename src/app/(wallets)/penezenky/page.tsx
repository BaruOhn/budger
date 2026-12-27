import type { Metadata } from "next";
import { redirect } from "next/navigation";

import WalletsClientPage from "@/features/wallets/components/WalletsClientPage";
import { findHomeWalletId } from "@/features/wallets/last-wallet";
import { requireUserId } from "@/lib/auth-utils";

export const metadata: Metadata = { title: "Peněženky" };

/**
 * Vykreslí úvod pro uživatele bez peněženky. Kdo peněženku má, přejde
 * rovnou do naposledy otevřené.
 */
export default async function WalletsPage() {
  const userId = await requireUserId();

  const walletId = await findHomeWalletId(userId);

  if (walletId) {
    redirect(`/${walletId}`);
  }

  return <WalletsClientPage />;
}
