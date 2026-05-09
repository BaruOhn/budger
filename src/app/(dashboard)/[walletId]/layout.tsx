// app/(dashboard)/[walletId]/layout.tsx
import { Sidebar } from "@/features/navigation/components/Sidebar";
import { Header } from "@/features/navigation/components/Header";
import { requireWalletAccess } from "@/lib/auth-utils";

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ walletId: string }>; 
}) {
  const { walletId } = await params; 
  
  // Získáme peněženku přes naši bezpečnou funkci (ta rovnou vyřeší i případné přesměrování)
  const { wallet } = await requireWalletAccess(walletId);

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Předáváme jméno do Sidebaru */}
      <Sidebar walletId={walletId} walletName={wallet.name} />
      
      <div className="flex min-w-0 flex-1 flex-col h-full">
        <Header walletId={walletId} />
        <main className="flex-1 overflow-y-auto pl-4 pb-8 pt-4 md:pl-6 lg:pl-8">
          <div className="mx-auto max-w-7xl">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}