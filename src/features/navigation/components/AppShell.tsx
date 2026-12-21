import type { ReactNode } from "react";

import { MobileMenuProvider } from "@/components/ui/MobileMenuProvider";
import { isAssistantConfigured } from "@/features/assistant/ai-client";
import type { WalletData } from "@/features/wallets/types";
import { cn } from "@/lib/utils";

import MobileBottomNav from "./MobileBottomNav";
import Sidebar from "./Sidebar";
import type { UserMenuUser } from "./UserMenu";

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
           * Na velkém monitoru omezíme šířku obsahu (1280 px), jinak by
           * byl název řádku daleko od částky. Omezíme ji až od šířky
           * `main` 1440 px, aby vpravo zbylo aspoň 160 px; při menším
           * přebytku vypadal obsah rozbitě zarovnaný.
           *
           * Přehled (`data-wide-content`) má karty ve třech sloupcích, smí
           * proto mít 1408 px od šířky 1600 px. Maximum je v proměnné, aby
           * se jím řídila i hlavička stránky.
           */}
          <div className="w-full shrink-0 has-data-full-height:min-h-0 has-data-full-height:flex-1 max-w-(--content-max) [--content-max:100vw] @[90rem]/main:[--content-max:80rem] has-data-wide-content:[--content-max:100vw] @[100rem]/main:has-data-wide-content:[--content-max:88rem]">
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
