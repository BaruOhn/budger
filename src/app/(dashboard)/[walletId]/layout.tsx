// app/(dashboard)/[walletId]/layout.tsx

import { Sidebar } from "@/features/navigation/components/Sidebar";
import { Header } from "@/features/navigation/components/Header";
import { requireWalletAccess } from "@/lib/auth-utils";

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{
    walletId: string;
  }>;
}) {
  const { walletId } = await params;
  const { wallet } =
    await requireWalletAccess(walletId);

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar
        walletId={walletId}
        walletName={wallet.name}
      />

      <div
        className="
          flex min-h-0 min-w-0
          flex-1 flex-col
          overflow-hidden
        "
      >
        <Header walletId={walletId} />

        <main
          className="
            min-h-0 flex-1
            overflow-y-auto
            pb-8 pl-4 pt-4
            md:pl-6
            lg:pl-8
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
    </div>
  );
}