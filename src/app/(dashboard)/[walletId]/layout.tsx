import { cookies } from "next/headers";

import { AppShell } from "@/features/navigation/components/AppShell";
import {
  isSidebarCollapsed,
  SIDEBAR_COOKIE_NAME,
} from "@/features/navigation/sidebar-state";
import { getUserMenuData } from "@/features/profile/queries";
import GoalCelebration from "@/features/savings/components/GoalCelebration";
import { getPendingGoalCelebrations } from "@/features/savings/queries";
import { rememberLastWallet } from "@/features/wallets/last-wallet";
import { WalletBalanceProvider } from "@/features/wallets/components/WalletBalanceProvider";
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

  const [wallets, user, cookieStore, , pendingCelebrations] = await Promise.all(
    [
      getWalletsWithBalances(userId),
      getUserMenuData(),
      cookies(),
      rememberLastWallet(userId, walletId),

      // Splněné cíle čekající na gratulaci (SAV-9), až po pravidelných platbách.
      getPendingGoalCelebrations(walletId),
    ],
  );

  return (
    <AppShell
      walletId={walletId}
      wallets={wallets}
      user={user}
      initialCollapsed={isSidebarCollapsed(
        cookieStore.get(SIDEBAR_COOKIE_NAME)?.value,
      )}
    >
      {/* Volné peníze pro upozornění v okně vkladu do spoření. */}
      <WalletBalanceProvider
        balance={wallets.find((wallet) => wallet.id === walletId)?.balance ?? 0}
      >
        {children}

        <GoalCelebration walletId={walletId} pending={pendingCelebrations} />
      </WalletBalanceProvider>
    </AppShell>
  );
}
