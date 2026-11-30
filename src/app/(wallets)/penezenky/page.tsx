import { redirect } from "next/navigation";

import { requireUserId } from "@/lib/auth-utils";
import WalletsClient from "@/features/wallets/components/WalletsClient";
import { findHomeWalletId } from "@/features/wallets/last-wallet";

/**
 * Úvod pro uživatele bez peněženky. Kdo peněženku má,
 * přejde rovnou do té naposledy otevřené.
 */
export default async function WalletsPage() {
  const userId = await requireUserId();

  const walletId = await findHomeWalletId(userId);

  if (walletId) {
    redirect(`/${walletId}`);
  }

  return <WalletsClient />;
}
