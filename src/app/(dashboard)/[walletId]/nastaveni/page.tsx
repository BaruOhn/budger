import WalletGeneralSettings from "@/features/wallets/components/WalletGeneralSettings";

import { requireWalletAccess } from "@/lib/auth-utils";
import { toNumber } from "@/lib/decimal";

/**
 * Záložka Obecné: název, barva, počáteční zůstatek a smazání peněženky.
 */
export default async function WalletGeneralSettingsPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  // Řádek peněženky se načítá už při ověření přístupu.
  const { wallet } = await requireWalletAccess(walletId);

  return (
    // Klíč: po přepnutí peněženky se formulář naplní jejími údaji.
    <WalletGeneralSettings
      key={wallet.id}
      walletId={wallet.id}
      initialName={wallet.name}
      initialColor={wallet.color}
      initialOpeningBalance={toNumber(wallet.openingBalance)}
    />
  );
}
