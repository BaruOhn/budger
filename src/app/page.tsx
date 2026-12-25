import { redirect } from "next/navigation";

import { requireUserId } from "@/lib/auth-utils";
import { findHomeWalletId } from "@/features/wallets/last-wallet";

/**
 * Přesměruje na naposledy otevřenou peněženku, uživatele bez peněženky
 * na úvod s jejím vytvořením.
 */
export default async function RootPage() {
  const userId = await requireUserId();

  const walletId = await findHomeWalletId(userId);

  redirect(walletId ? `/${walletId}` : "/penezenky");
}
