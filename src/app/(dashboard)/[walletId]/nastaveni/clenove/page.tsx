import { requireWalletAccess } from "@/lib/auth-utils";

import WalletMembersSettings from "@/features/wallets/components/WalletMembersSettings";
import WalletSettingsHeader from "@/features/wallets/components/WalletSettingsHeader";
import { getWalletMembers } from "@/features/wallets/members";

/**
 * Záložka Nastavení › Členové (NEW-8 S2b): kdo má do peněženky přístup.
 */
export default async function WalletMembersPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  // Ověření přístupu je v cache, řádek peněženky se znovu nenačítá.
  const { wallet } = await requireWalletAccess(walletId);

  const data = await getWalletMembers(walletId);

  return (
    <>
      <WalletSettingsHeader walletId={walletId} />

      {/* Klíč: po přepnutí peněženky se stav (rozpracovaná akce) vynuluje. */}
      <WalletMembersSettings
        key={wallet.id}
        walletId={walletId}
        walletName={wallet.name}
        data={data}
      />
    </>
  );
}
