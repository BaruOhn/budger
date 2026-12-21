import type { ReactNode } from "react";

import AppHeader from "@/features/navigation/components/AppHeader";
import { getUserMenuData } from "@/features/profile/queries";

export default async function WalletsLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getUserMenuData();

  return (
    /*
     * Výška podle viditelné plochy (`dvh`) a menší odsazení, aby se
     * prázdný stav s jezevcem vešel bez posouvání i v Safari, kde
     * zabírá místo lišta okna.
     */
    <div className="min-h-dvh bg-background">
      <AppHeader user={user} />

      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
    </div>
  );
}
