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
         * PAGE_GUTTER_RIGHT), na mobilu mají okraj vpravo samy
         * (`rounded-bleed`).
         *
         * Dolní odsazení má jen `main`, stránky si ho nepřidávají (FE-1).
         * Na mobilu je pod obsahem místo pro spodní lištu a plovoucí „+“.
         * Obal obsahu roste s obsahem, takže se odsazení uplatní i při
         * posouvání; stránka na celou výšku (Asistent, `data-full-height`)
         * dostane přesně zbylou výšku.
         */}
        <main
          data-app-main
          className={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto",
            /*
             * Bez „odpružení“ na okrajích: potažením za horní okraj
             * prohlížeč obsah posunul dolů a nad fialovou hlavičkou
             * odkryl bílé pozadí stránky – hlavička vypadala useknutě.
             * Podklad `main` měnit nejde: bílé plátno obsahu je právě
             * průhledný `main` nad pozadím stránky.
             */
            "overscroll-y-none",
            "pl-4 pt-5 md:pl-6 md:pt-8 lg:pl-8",
            "pb-[calc(10rem+env(safe-area-inset-bottom))] md:pb-12",
            /*
             * Stránka na celou výšku (Asistent) má dole jen místo pro
             * spodní lištu, od tabletu 12 px (15. 12. 2026, dřív 32 –
             * pole pro zprávu zbytečně vysoko nad okrajem).
             */
            "has-[[data-full-height]]:pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:has-[[data-full-height]]:pb-3",
            /*
             * Od tabletu je `main` pojmenovaný kontejner `main` – podle
             * jeho šířky se omezuje obsah (níže). Na mobilu kontejner
             * není: plovoucí „+“ (`fixed`, jen mobil) by uvnitř kontejneru
             * nebyl připnutý k obrazovce.
             */
            "md:@container/main",
          )}
        >
          {/*
           * Obsah je nejvýš 1280 px široký a zarovnaný vlevo k sidebaru
           * (rozhodnuto 13. 12. 2026) – na velkém monitoru by řádky byly
           * přes 1500 px a název s částkou daleko od sebe.
           *
           * Omezí se ale až tehdy, když má `main` pro obsah aspoň 1440 px,
           * takže vpravo zbude nejméně 160 px. Při menším přebytku (např.
           * sbalený sidebar na notebooku: 48 px vpravo proti 32 px vlevo)
           * vypadal obsah jako rozbitě zarovnaný – do té doby proto sahá
           * k okraji. Karty a seznamy zaoblené jen vlevo se zaoblí i vpravo
           * při stejné podmínce (`rounded-bleed`).
           *
           * Přehled (`data-wide-content`, 19. 12. 2026) smí být širší:
           * 1408 px, až když má `main` aspoň 1600 px (stejný důvod). Jeho
           * karty jsou ve třech sloupcích, dlouhé řádky tam nevznikají a při
           * 1280 px by byly zbytečně úzké. Maximum je v proměnné, aby se
           * jím řídila i hlavička stránky (`PageHeader`).
           */}
          <div className="w-full shrink-0 has-[[data-full-height]]:min-h-0 has-[[data-full-height]]:flex-1 max-w-(--content-max) [--content-max:100vw] @[90rem]/main:[--content-max:80rem] has-[[data-wide-content]]:[--content-max:100vw] @[100rem]/main:has-[[data-wide-content]]:[--content-max:88rem]">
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
