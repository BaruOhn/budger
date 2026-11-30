import { getUserMenuData } from "@/features/profile/queries";
import { WalletHeader } from "@/features/wallets/components/WalletsHeader";

export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUserMenuData();

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <WalletHeader user={user} />

      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 md:py-12 lg:px-8">
        {children}
      </main>
    </div>
  );
}
