import { cookies } from "next/headers";

import { AppShell } from "@/features/navigation/components/AppShell";
import {
  isSidebarCollapsed,
  SIDEBAR_COOKIE_NAME,
} from "@/features/navigation/sidebar-state";
import { getUserMenuData } from "@/features/profile/queries";
import { rememberLastWallet } from "@/features/wallets/last-wallet";
import { getWalletsWithBalances } from "@/features/wallets/queries";
import { requireWalletAccess } from "@/lib/auth-utils";

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  /*
   * Přístup (a s ním generování pravidelných plateb) se ověří první,
   * zůstatky v přepínači pak zahrnou i dnes vygenerované platby.
   */
  const { userId } = await requireWalletAccess(walletId);

  const [wallets, user, cookieStore] = await Promise.all([
    getWalletsWithBalances(userId),
    getUserMenuData(),
    cookies(),
    rememberLastWallet(userId, walletId),
  ]);

  return (
    <AppShell
      walletId={walletId}
      wallets={wallets}
      user={user}
      initialCollapsed={isSidebarCollapsed(
        cookieStore.get(SIDEBAR_COOKIE_NAME)?.value,
      )}
    >
      {children}
    </AppShell>
  );
}
