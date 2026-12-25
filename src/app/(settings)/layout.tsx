import type { ReactNode } from "react";
import { cookies } from "next/headers";

import AppHeader from "@/features/navigation/components/AppHeader";
import AppShell from "@/features/navigation/components/AppShell";
import {
  isSidebarCollapsed,
  SIDEBAR_COOKIE_NAME,
} from "@/features/navigation/sidebar-state";
import { getUserMenuData } from "@/features/profile/queries";
import { findHomeWalletId } from "@/features/wallets/last-wallet";
import { getWalletsWithBalances } from "@/features/wallets/queries";
import { requireUserId } from "@/lib/auth-utils";

/**
 * Vykreslí rozvržení Profilu.
 *
 * Profil nepatří k peněžence (adresa `/profil`), ale vypadá jako
 * ostatní stránky, proto má postranní panel naposledy otevřené
 * peněženky. Uživatel bez peněženky má jen horní lištu jako úvod.
 */
export default async function SettingsLayout({
  children,
}: {
  children: ReactNode;
}) {
  const userId = await requireUserId();

  const [walletId, user] = await Promise.all([
    findHomeWalletId(userId),
    getUserMenuData(),
  ]);

  if (!walletId) {
    return (
      <div className="min-h-dvh bg-background text-foreground">
        <AppHeader user={user} />

        {/*
         * Bez postranního panelu zarovnáme obsah s logem a avatarem horní
         * lišty, proto má stejnou šířku a odsazení jako `AppHeader`.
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
