import { getUserMenuData } from "@/features/profile/queries";
import { WalletHeader } from "@/features/wallets/components/WalletsHeader";

export default async function WalletsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUserMenuData();

  return (
    /*
     * Výška podle viditelné plochy (`dvh`) a menší odsazení obsahu –
     * prázdný stav s jezevcem se vejde bez posouvání i v Safari, kde
     * zabírá místo lišta okna (15. 12. 2026).
     */
    <div className="min-h-dvh bg-background">
      <WalletHeader user={user} />

      <main className="mx-auto max-w-7xl px-6 py-8">
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
          {children}
        </div>
      </main>
    </div>
  );
}
