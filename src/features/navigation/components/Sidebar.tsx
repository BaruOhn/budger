"use client";

import { useEffect, useState } from "react";

import Link from "next/link";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";

import Brand from "@/components/ui/Brand";
import SolarIconsAttribution from "@/components/ui/SolarIconsAttribution";
import { UserMenu, type UserMenuUser } from "@/components/ui/UserMenu";
import {
  PRIMARY_NAV,
  SETTINGS_NAV_ITEM,
} from "@/features/navigation/constants";
import type { WalletData } from "@/features/wallets/types";
import { cn } from "@/lib/utils";

import { saveSidebarCollapsed } from "../sidebar-state";
import type { NavItem } from "../types";
import { useIsDesktop } from "../use-is-desktop";
import { useWalletNav } from "../use-wallet-nav";

import { useMobileMenu } from "./MobileMenu";
import { MobileMenuPanel } from "./MobileMenuPanel";
import { WalletSwitcher } from "./WalletSwitcher";
import { TEXT } from "@/components/ui/typography";

type SidebarProps = {
  walletId: string;

  // Všechny peněženky uživatele pro přepínač.
  wallets: WalletData[];
  user: UserMenuUser;

  // Výchozí stav z cookie, aby server vykreslil správnou šířku.
  initialCollapsed: boolean;

  // Je nastavené AI? Bez něj se položka Asistent v menu nezobrazí.
  assistantEnabled: boolean;
};

/*
 * Stav menu v atributu `data-sidebar` (FE-1, rozhodnutí 32), podle něj
 * CSS varianta `sidebar-compact:` sbalí obsah:
 * - „collapsed“ – ručně sbalené (uložené v cookie), na všech šířkách;
 * - „auto“ – rozbalené od 1024 px, na tabletu (768–1023 px) sbalené;
 * - „overlay“ – na tabletu ručně rozbalené přes obsah (neukládá se).
 * Pod 768 px je sidebar schovaný: stránky pro práci s penězi jsou ve
 * spodní liště, ostatní v menu přes celou obrazovku (MobileMenu).
 */
type SidebarMode = "collapsed" | "auto" | "overlay";

export const Sidebar = ({
  walletId,
  wallets,
  user,
  initialCollapsed,
  assistantEnabled,
}: SidebarProps) => {
  const [collapsed, setCollapsed] = useState(initialCollapsed);

  // Tablet: menu vysunuté přes obsah.
  const [overlayOpen, setOverlayOpen] = useState(false);

  const mobileMenu = useMobileMenu();

  /*
   * Šířka obrazovky jen pro popisky tlačítka pro čtečky; vzhled řeší
   * CSS. Na serveru se počítá s počítačem.
   */
  const isDesktop = useIsDesktop();

  const mode: SidebarMode = overlayOpen
    ? "overlay"
    : collapsed
      ? "collapsed"
      : "auto";

  const isCompact = !overlayOpen && (collapsed || !isDesktop);

  const closeOverlay = () => setOverlayOpen(false);

  // Vysunuté menu na tabletu zavře Escape (klik mimo zavře pozadí).
  useEscape(overlayOpen, closeOverlay);

  const toggle = () => {
    // Na tabletu se menu jen vysune přes obsah, volba se neukládá.
    if (!window.matchMedia("(min-width: 64rem)").matches) {
      setOverlayOpen(!overlayOpen);

      return;
    }

    const next = !isCompact;

    setOverlayOpen(false);
    setCollapsed(next);
    saveSidebarCollapsed(next);
  };

  const toggleLabel = isCompact ? "Rozbalit menu" : "Sbalit menu";

  return (
    <>
      <div
        data-sidebar={mode}
        className={cn(
          /*
           * Zabírá místo vedle obsahu; vysunuté menu přes obsah ne.
           * Šířka 272 px (15. 12. 2026, dřív 320) – na notebooku zbude
           * víc místa obsahu, názvy položek i peněženky se vejdou.
           */
          "relative z-40 hidden shrink-0 md:block",
          "w-68 sidebar-compact:w-20",
          overlayOpen && "max-lg:w-20",
        )}
      >
        {/* Ztmavené pozadí pod vysunutým menu – klik na něj menu zavře. */}
        {overlayOpen && (
          <div
            aria-hidden="true"
            onClick={closeOverlay}
            className="fixed inset-0 bg-overlay backdrop-blur-[2px] lg:hidden"
          />
        )}

        <aside
          className={cn(
            "absolute inset-y-0 left-0 z-10 flex min-h-0 flex-col bg-surface",
            "transition-[width] duration-200",
            // Shora 10 px: logo je ve výšce nadpisu stránky v hlavičce.
            "w-68 px-4 pb-5 pt-2.5 sidebar-compact:w-20 sidebar-compact:px-3 sidebar-compact:pb-5 sidebar-compact:pt-2.5",
            overlayOpen && "max-lg:shadow-overlay",
          )}
        >
          <header className="shrink-0 border-b border-border pb-5">
            {/*
             * Nahoře jen logo – ve výšce nadpisu stránky v hlavičce.
             * Sbalení menu je v patičce u uživatele (14. 12. 2026).
             */}
            <div className="flex items-center sidebar-compact:justify-center">
              <BrandLink walletId={walletId} onNavigate={closeOverlay} />
            </div>

            <div className="mt-4">
              <WalletSwitcher wallets={wallets} currentWalletId={walletId} />
            </div>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden pt-4">
            <SidebarNav
              walletId={walletId}
              assistantEnabled={assistantEnabled}
              onNavigate={closeOverlay}
            />
          </div>

          <footer className="shrink-0 space-y-3 border-t border-border pt-4">
            {/*
             * Uživatel a vedle něj sbalení menu (rozhodnuto 14. 12. 2026 –
             * nahoře mezi logem a nadpisem stránky ikona visela uprostřed
             * prázdného místa). Ve sbaleném menu je ikona nad avatarem.
             */}
            <div className="flex items-center gap-1 sidebar-compact:flex-col-reverse sidebar-compact:gap-3">
              <div className="min-w-0 flex-1 sidebar-compact:flex-none">
                <UserMenu user={user} variant="sidebar" />
              </div>

              <button
                type="button"
                onClick={toggle}
                aria-label={toggleLabel}
                aria-expanded={!isCompact}
                title={toggleLabel}
                className={ICON_BUTTON_CLASS_NAME}
              >
                <PanelLeftClose
                  size={19}
                  aria-hidden="true"
                  className="sidebar-compact:hidden"
                />

                <PanelLeftOpen
                  size={19}
                  aria-hidden="true"
                  className="hidden sidebar-compact:block"
                />
              </button>
            </div>

            {/*
             * Licence CC BY 4.0 vyžaduje uvést autora ikon kategorií.
             * Ve sbaleném menu je plné znění v okně „O aplikaci“
             * v uživatelském menu.
             */}
            <SolarIconsAttribution
              compact
              className="px-2 sidebar-compact:hidden"
            />
          </footer>
        </aside>
      </div>

      {mobileMenu?.isOpen && (
        <MobileMenuPanel
          walletId={walletId}
          wallets={wallets}
          user={user}
          onClose={mobileMenu.close}
        />
      )}
    </>
  );
};

const ICON_BUTTON_CLASS_NAME =
  "flex size-9 shrink-0 items-center justify-center rounded-full text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground";

function BrandLink({
  walletId,
  onNavigate,
}: {
  walletId: string;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={`/${walletId}`}
      onClick={onNavigate}
      aria-label="Budger – Přehled"
      className="rounded-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    >
      <Brand nameClassName="sidebar-compact:hidden" />
    </Link>
  );
}

// Stránky peněženky v sidebaru.
function SidebarNav({
  walletId,
  assistantEnabled,
  onNavigate,
}: {
  walletId: string;
  assistantEnabled: boolean;
  onNavigate: () => void;
}) {
  const { hrefFor, isActive } = useWalletNav(walletId);

  const items = PRIMARY_NAV.filter(
    (item) => !item.requiresAssistant || assistantEnabled,
  );

  return (
    <nav aria-label="Hlavní navigace">
      <ul className="space-y-1">
        {items.map((item) => (
          <li key={item.name}>
            <SidebarLink
              item={item}
              href={hrefFor(item)}
              isActive={isActive(item)}
              onNavigate={onNavigate}
            />
          </li>
        ))}
      </ul>

      {/* Nastavení peněženky je oddělené od běžně používaných stránek. */}
      <div className="mt-6 border-t border-border pt-4">
        <SidebarLink
          item={SETTINGS_NAV_ITEM}
          href={hrefFor(SETTINGS_NAV_ITEM)}
          isActive={isActive(SETTINGS_NAV_ITEM)}
          onNavigate={onNavigate}
        />
      </div>
    </nav>
  );
}

function SidebarLink({
  item,
  href,
  isActive,
  onNavigate,
}: {
  item: NavItem;
  href: string;
  isActive: boolean;
  onNavigate: () => void;
}) {
  const Icon = item.icon;

  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={isActive ? "page" : undefined}
      // Ve sbaleném menu je název vidět jako tooltip po najetí myší.
      title={item.name}
      className={cn(
        TEXT.item,
        "group flex h-11 w-full min-w-0 items-center gap-3 rounded-full px-3",
        "transition-[background-color,color,transform] duration-200",
        "sidebar-compact:justify-center sidebar-compact:px-0",
        isActive
          ? "bg-primary text-primary-foreground shadow-raised"
          : "text-foreground hover:bg-surface-hover",
      )}
    >
      <Icon
        size={21}
        aria-hidden="true"
        className={cn(
          "shrink-0 transition-transform duration-200 group-hover:scale-105",
          !isActive && "text-foreground-muted",
        )}
      />

      {/* Čtečka obrazovky přečte název i ve sbaleném menu. */}
      <span className="min-w-0 flex-1 truncate sidebar-compact:sr-only">
        {item.name}
      </span>
    </Link>
  );
}

// Escape zavře vysunuté menu (tablet i mobil).
function useEscape(isActive: boolean, onEscape: () => void) {
  useEffect(() => {
    if (!isActive) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onEscape();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isActive, onEscape]);
}
