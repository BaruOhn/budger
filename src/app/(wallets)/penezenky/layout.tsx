import { getUserMenuData } from "@/features/profile/queries";
import { WalletHeader } from "@/features/wallets/components/WalletsHeader";

export default async function WalletsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUserMenuData();

  return (
    <div className="min-h-screen bg-background">
      <WalletHeader user={user} />

      <main className="mx-auto max-w-7xl p-6 py-12">
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
          {children}
        </div>
      </main>
    </div>
  );
}
