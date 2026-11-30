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
       * stránky. Odsazení je stejné vlevo i vpravo (FE-9).
       */}
      <main
        className="
          min-h-0 min-w-0 flex-1
          overflow-y-auto
          px-4 pb-8 pt-4
          md:px-6
          lg:px-8
        "
      >
        <div
          className="
            mx-auto
            h-full min-h-0
            max-w-7xl
          "
        >
          {children}
        </div>
      </main>
    </div>
  );
}
