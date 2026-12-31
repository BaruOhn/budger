import type { ReactNode } from "react";

import { MobileMenuProvider } from "@/components/ui/MobileMenuProvider";
import { isAssistantConfigured } from "@/features/assistant/ai-client";
import type { WalletData } from "@/features/wallets/types";
import { cn } from "@/lib/utils";

import type { UserMenuUser } from "../types";
import MobileBottomNav from "./MobileBottomNav";
import Sidebar from "./Sidebar";

/**
 * Vykreslí rozvržení aplikace: postranní panel s navigací peněženky
 * a obsah stránky.
 *
 * Používá ho i Profil, který k peněžence nepatří, ale ukazuje panel
 * naposledy otevřené peněženky, aby vypadal jako ostatní stránky.
 */
export default function AppShell({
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
  const assistantEnabled = isAssistantConfigured();

  return (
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
         * Obsah odsazujeme jen zleva: seznamy a karty sahají k pravému
         * okraji (viz `PAGE_GUTTER_RIGHT`). Dolní odsazení má jen `main`,
         * na mobilu s místem pro spodní lištu a plovoucí „+“.
         */}
        <main
          data-app-main
          className={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto",
            /*
             * Bez odpružení na okrajích: potažením za horní okraj by se nad
             * fialovou hlavičkou odkrylo pozadí stránky.
             */
            "overscroll-y-none",
            "pl-4 pt-5 md:pl-6 md:pt-8 lg:pl-8",
            "pb-[calc(10rem+env(safe-area-inset-bottom))] md:pb-12",
            // Stránka na celou výšku (Asistent) má dole jen místo pro spodní lištu.
            "has-data-full-height:pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:has-data-full-height:pb-3",
            /*
             * Kontejner jen od tabletu: plovoucí „+“ na mobilu je `fixed`
             * a uvnitř kontejneru by nebyl připnutý k obrazovce.
             */
            "md:@container/main",
          )}
        >
          {/*
           * Na velkém monitoru obsah vycentrujeme a omezíme na 1408 px, aby
           * název řádku nebyl daleko od částky a na Přehled se vešly tři
           * sloupce karet. S pravým okrajem 32 px je to 1440 px (`max-w-360`).
           * Stejné maximum má i `PageHeader` a `rounded-bleed`.
           */}
          <div className="mx-auto w-full max-w-360 shrink-0 has-data-full-height:min-h-0 has-data-full-height:flex-1">
            {children}
          </div>
        </main>

        <MobileBottomNav
          walletId={walletId}
          assistantEnabled={assistantEnabled}
        />
      </div>
    </MobileMenuProvider>
  );
}
