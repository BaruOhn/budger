import PageHeader from "@/components/ui/PageHeader";

import DashboardCardsSettings from "@/features/dashboard/components/DashboardCardsSettings";

import { isDashboardCardId } from "@/features/dashboard/dashboardCards";

import { requireWalletAccess } from "@/lib/auth-utils";

export default async function WalletSettingsPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  // Řádek peněženky se načítá už při ověření přístupu.
  const { wallet } = await requireWalletAccess(walletId);

  /*
   * Neznámá ID v databázi (např. po odebrání karty) by server
   * při uložení odmítl, proto formulář dostane jen platná.
   */
  const hiddenCards = wallet.hiddenDashboardCards.filter(isDashboardCardId);

  return (
    <div className="flex flex-col gap-6 pb-12">
      <PageHeader title="Nastavení peněženky" />

      <DashboardCardsSettings
        walletId={walletId}
        initialHiddenCards={hiddenCards}
      />
    </div>
  );
}
