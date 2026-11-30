import DashboardCardsSettings from "@/features/dashboard/components/DashboardCardsSettings";

import { isDashboardCardId } from "@/features/dashboard/dashboardCards";

import { requireWalletAccess } from "@/lib/auth-utils";

/**
 * Záložka Přehled: které karty se na Přehledu zobrazí (FE-24).
 */
export default async function DashboardSettingsPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  const { wallet } = await requireWalletAccess(walletId);

  /*
   * Neznámá ID v databázi (např. po odebrání karty) by server
   * při uložení odmítl, proto formulář dostane jen platná.
   */
  const hiddenCards = wallet.hiddenDashboardCards.filter(isDashboardCardId);

  return (
    <DashboardCardsSettings
      key={wallet.id}
      walletId={walletId}
      initialHiddenCards={hiddenCards}
    />
  );
}
