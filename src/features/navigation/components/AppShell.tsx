import type { ReactNode } from "react";

import type { UserMenuUser } from "@/components/ui/UserMenu";

import type { WalletData } from "@/features/wallets/types";

import { isAssistantConfigured } from "@/features/assistant/ai-client";
import { cn } from "@/lib/utils";

import { MobileBottomNav, MobileMenuProvider } from "./MobileMenu";
import { Sidebar } from "./Sidebar";

/**
 * Rozvržení aplikace: postranní panel s navigací peněženky a obsah
 * stránky. Sdílí ho stránky peněženky i Profil (PR1), který k peněžence
 * nepatří, ale ukazuje panel naposledy otevřené peněženky.
 */
export function AppShell({
  walletId,
  wallets,
  user,
  initialCollapsed,
  children,
}: {
  walletId: string;
  wallets: WalletData[];
  user: UserMenuUser;
  initialCollapsed: boolean;
  children: ReactNode;
}) {
  // Bez nastaveného AI se položka Asistent v menu nezobrazí.
  const assistantEnabled = isAssistantConfigured();

  return (
    // Stav mobilního menu sdílí sidebar a ikona menu v `PageHeader`.
    <MobileMenuProvider>
      <div className="flex h-dvh overflow-hidden">
        <Sidebar
          walletId={walletId}
          wallets={wallets}
          user={user}
          initialCollapsed={initialCollapsed}
          assistantEnabled={assistantEnabled}
        />

        {/*
         * Horní lišta byla zrušena (rozhodnutí 17), obsah začíná nadpisem
         * stránky. Odsazení shora (`pt-8`) dává nadpisu místo od horního
         * okraje (sidebar má vlastní, menší odsazení). Obsah je odsazený
         * jen zleva: seznamy a karty sahají až k pravému okraji (viz
         * PAGE_GUTTER_RIGHT).
         *
         * Dolní odsazení má jen `main`, stránky si ho nepřidávají (FE-1).
         * Na mobilu je pod obsahem místo pro spodní lištu a plovoucí „+“.
         * Obal obsahu roste s obsahem, takže se odsazení uplatní i při
         * posouvání; stránka na celou výšku (Asistent, `data-full-height`)
         * dostane přesně zbylou výšku.
         */}
        <main
          className={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto",
            "pl-4 pt-5 md:pl-6 md:pt-8 lg:pl-8",
            "pb-[calc(10rem+env(safe-area-inset-bottom))] md:pb-12",
            "has-[[data-full-height]]:pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:has-[[data-full-height]]:pb-8",
          )}
        >
          <div className="shrink-0 has-[[data-full-height]]:min-h-0 has-[[data-full-height]]:flex-1">
            {children}
          </div>
        </main>

        <MobileBottomNav walletId={walletId} />
      </div>
    </MobileMenuProvider>
  );
}
