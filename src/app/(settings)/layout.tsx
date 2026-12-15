import { cookies } from "next/headers";

import { AppShell } from "@/features/navigation/components/AppShell";
import {
  isSidebarCollapsed,
  SIDEBAR_COOKIE_NAME,
} from "@/features/navigation/sidebar-state";
import { getUserMenuData } from "@/features/profile/queries";
import { findHomeWalletId } from "@/features/wallets/last-wallet";
import { getWalletsWithBalances } from "@/features/wallets/queries";
import { WalletHeader } from "@/features/wallets/components/WalletsHeader";
import { requireUserId } from "@/lib/auth-utils";

/**
 * Profil nepatří k peněžence (adresa `/profil`), ale vypadá jako
 * ostatní stránky (PR1): postranní panel naposledy otevřené peněženky.
 * Uživatel bez peněženky má jen horní lištu jako úvod „Zatím tu nic není“.
 */
export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const userId = await requireUserId();

  const [walletId, user] = await Promise.all([
    findHomeWalletId(userId),
    getUserMenuData(),
  ]);

  if (!walletId) {
    return (
      <div className="min-h-dvh bg-background text-foreground">
        <WalletHeader user={user} />

        {/*
         * Bez sidebaru je obsah ve sloupci zarovnaném s logem a avatarem
         * horní lišty (stejná šířka a odsazení jako `WalletHeader`).
         * Profil tu vypíná rám hlavičky a karty jsou zaoblené dokola.
         */}
        <main className="mx-auto max-w-7xl px-4 py-8 2xl:px-0">{children}</main>
      </div>
    );
  }

  const [wallets, cookieStore] = await Promise.all([
    getWalletsWithBalances(userId),
    cookies(),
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
