import { cookies } from "next/headers";

import { Sidebar } from "@/features/navigation/components/Sidebar";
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
    <div className="flex h-dvh overflow-hidden">
      <Sidebar
        walletId={walletId}
        wallets={wallets}
        user={user}
        initialCollapsed={isSidebarCollapsed(
          cookieStore.get(SIDEBAR_COOKIE_NAME)?.value,
        )}
      />

      {/*
       * Horní lišta byla zrušena (rozhodnutí 17), obsah začíná nadpisem
       * stránky. Obsah je odsazený jen zleva: seznamy a karty sahají
       * až k pravému okraji (viz PAGE_GUTTER_RIGHT).
       */}
      <main
        className="
          min-h-0 min-w-0 flex-1
          overflow-y-auto
          pb-8 pl-4 pt-4
          md:pl-6
          lg:pl-8
        "
      >
        <div className="h-full min-h-0">{children}</div>
      </main>
    </div>
  );
}
