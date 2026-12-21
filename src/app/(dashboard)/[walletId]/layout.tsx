import type { ReactNode } from "react";
import { cookies } from "next/headers";

import AppShell from "@/features/navigation/components/AppShell";
import {
  isSidebarCollapsed,
  SIDEBAR_COOKIE_NAME,
} from "@/features/navigation/sidebar-state";
import { getUserMenuData } from "@/features/profile/queries";
import GoalCelebration from "@/features/savings/components/GoalCelebration";
import { getPendingGoalCelebrations } from "@/features/savings/queries";
import { WalletBalanceProvider } from "@/features/wallets/components/WalletBalanceProvider";
import { rememberLastWallet } from "@/features/wallets/last-wallet";
import { getWalletsWithBalances } from "@/features/wallets/queries";
import { requireWalletAccess } from "@/lib/auth-utils";

export default async function DashboardLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  /*
   * Přístup ověříme první, protože s ním se generují pravidelné platby
   * a zůstatky v přepínači je pak už zahrnou.
   */
  const { userId } = await requireWalletAccess(walletId);

  const [wallets, user, cookieStore, , pendingCelebrations] = await Promise.all(
    [
      getWalletsWithBalances(userId),
      getUserMenuData(),
      cookies(),
      rememberLastWallet(userId, walletId),
      // Až po pravidelných platbách, které mohly cíl právě splnit.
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
      <WalletBalanceProvider
        balance={wallets.find((wallet) => wallet.id === walletId)?.balance ?? 0}
      >
        {children}

        <GoalCelebration walletId={walletId} pending={pendingCelebrations} />
      </WalletBalanceProvider>
    </AppShell>
  );
}
