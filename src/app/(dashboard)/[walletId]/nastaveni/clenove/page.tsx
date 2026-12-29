import type { Metadata } from "next";

import WalletMembersSettings from "@/features/wallets/components/WalletMembersSettings";
import { getWalletMembers } from "@/features/wallets/queries";
import { requireWalletAccess } from "@/lib/auth-utils";

export const metadata: Metadata = { title: "Členové" };

/**
 * Vykreslí záložku Nastavení › Členové.
 */
export default async function WalletMembersPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  // Ověření přístupu je v cache, takže řádek peněženky znovu nenačítáme.
  const { wallet } = await requireWalletAccess(walletId);

  const data = await getWalletMembers(walletId);

  /*
   * Hlavičku vykreslí klientská část, protože v ní má akci Pozvat člena.
   * Klíč po přepnutí peněženky vynuluje rozpracovanou akci.
   */
  return (
    <WalletMembersSettings
      key={wallet.id}
      walletId={walletId}
      walletName={wallet.name}
      data={data}
    />
  );
}
