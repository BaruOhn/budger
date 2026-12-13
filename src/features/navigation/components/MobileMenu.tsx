"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { Menu, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import { PRIMARY_NAV, SETTINGS_NAV_ITEM } from "../constants";
import { useWalletNav } from "../useWalletNav";

/*
 * Navigace na mobilu (FE-1, rozhodnutí 32 upravené 11. 12. 2026): pod
 * 768 px spodní lišta a menu přes celou obrazovku. Stav menu sdílí
 * tlačítko Menu v liště a sidebar (obsah menu), proto je v kontextu
 * (poskytuje ho `AppShell`).
 */
interface MobileMenuState {
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

const MobileMenuContext = createContext<MobileMenuState | null>(null);

export function MobileMenuProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  /*
   * Adresa, na které se menu otevřelo. Po přechodu na jinou stránku
   * (i přepnutí peněženky) se tak menu zavře samo, bez efektu.
   */
  const [openedOn, setOpenedOn] = useState<string | null>(null);

  const open = useCallback(() => setOpenedOn(pathname), [pathname]);

  // Stabilní funkce – efekty v menu (Escape) se nespouští znovu.
  const close = useCallback(() => setOpenedOn(null), []);

  const value = useMemo(
    () => ({ isOpen: openedOn === pathname, open, close }),
    [openedOn, pathname, open, close],
  );

  return (
    <MobileMenuContext.Provider value={value}>
      {children}
    </MobileMenuContext.Provider>
  );
}

export function useMobileMenu(): MobileMenuState | null {
  return useContext(MobileMenuContext);
}

/**
 * Spodní lišta na mobilu (pod 768 px): stránky pro každodenní práci
 * s penězi (Přehled, Transakce, Rozpočty, Spoření) a Menu, které otevře
 * menu přes celou obrazovku s peněženkou, Analýzou (Asistent, Historie),
 * nastavením a účtem. Lišta má tak vždy 5 položek, s AI i bez něj.
 * Pod lištou je odsazení pro ovládací pruh iPhonu.
 */
export function MobileBottomNav({ walletId }: { walletId: string }) {
  const menu = useMobileMenu();

  const { hrefFor, isActive } = useWalletNav(walletId);

  const barItems = PRIMARY_NAV.filter((item) => !item.mobileMenuOnly);

  // Menu je zvýrazněné i na stránkách, které jsou v něm (Historie…).
  const isMenuPageActive = [
    ...PRIMARY_NAV.filter((item) => item.mobileMenuOnly),
    SETTINGS_NAV_ITEM,
  ].some(isActive);

  return (
    <nav
      aria-label="Hlavní navigace"
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 md:hidden",
        "bg-surface shadow-[0_-4px_24px_rgb(0_0_0/0.08)]",
        "pb-[env(safe-area-inset-bottom)]",
      )}
    >
      <ul className="flex h-16 items-stretch px-1">
        {barItems.map((item) => (
          <li key={item.name} className="min-w-0 flex-1">
            <Link
              href={hrefFor(item)}
              aria-current={isActive(item) ? "page" : undefined}
              className={tabClassName(isActive(item))}
            >
              <TabIcon icon={item.icon} isActive={isActive(item)} />

              <span className="max-w-full truncate px-0.5">{item.name}</span>
            </Link>
          </li>
        ))}

        <li className="min-w-0 flex-1">
          <button
            type="button"
            onClick={menu?.open}
            aria-expanded={menu?.isOpen ?? false}
            aria-haspopup="dialog"
            className={tabClassName(isMenuPageActive)}
          >
            <TabIcon icon={Menu} isActive={isMenuPageActive} />

            <span>Menu</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}

function tabClassName(isActive: boolean) {
  return cn(
    "flex h-full w-full flex-col items-center justify-center gap-1",
    "text-[11px] font-bold transition-colors",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring",
    isActive ? "text-primary" : "text-foreground-muted hover:text-foreground",
  );
}

// Aktivní položka má ikonu na podkladu (jako zvýraznění v sidebaru).
function TabIcon({
  icon: Icon,
  isActive,
}: {
  icon: LucideIcon;
  isActive: boolean;
}) {
  return (
    <span
      className={cn(
        "flex h-8 w-14 items-center justify-center rounded-full transition-colors",
        isActive && "bg-primary-subtle",
      )}
    >
      <Icon size={21} aria-hidden="true" />
    </span>
  );
}
