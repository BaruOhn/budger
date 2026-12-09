import type { ReactNode } from "react";

import type { UserMenuUser } from "@/components/ui/UserMenu";

import type { WalletData } from "@/features/wallets/types";

import { isAssistantConfigured } from "@/features/assistant/ai-client";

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
  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar
        walletId={walletId}
        wallets={wallets}
        user={user}
        initialCollapsed={initialCollapsed}
        // Bez nastaveného AI se položka Asistent v menu nezobrazí.
        assistantEnabled={isAssistantConfigured()}
      />

      {/*
       * Horní lišta byla zrušena (rozhodnutí 17), obsah začíná nadpisem
       * stránky. Odsazení shora (`pt-8`) dává nadpisu místo od horního
       * okraje (sidebar má vlastní, menší odsazení). Obsah je odsazený
       * jen zleva: seznamy a karty sahají až k pravému okraji (viz
       * PAGE_GUTTER_RIGHT).
       */}
      <main
        className="
          min-h-0 min-w-0 flex-1
          overflow-y-auto
          pb-8 pl-4 pt-8
          md:pl-6
          lg:pl-8
        "
      >
        <div className="h-full min-h-0">{children}</div>
      </main>
    </div>
  );
}
