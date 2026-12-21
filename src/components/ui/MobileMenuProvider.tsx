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
import { Menu } from "lucide-react";

import { cn } from "@/lib/utils";

/*
 * Menu na mobilu otevírá tlačítko v hlavičce stránky, ale vykresluje ho
 * navigace aplikace, proto stav sdílíme přes kontext. Plovoucí „+“ se
 * podle něj skryje, aby nebylo nad menu.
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
   * Pamatujeme si adresu, na které se menu otevřelo. Po přechodu na jinou
   * stránku (i po přepnutí peněženky) se tak menu zavře samo, bez efektu.
   */
  const [openedOn, setOpenedOn] = useState<string | null>(null);

  const open = useCallback(() => setOpenedOn(pathname), [pathname]);

  // Stabilní funkce, aby se efekty v menu (Escape) nespouštěly znovu.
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

/**
 * Vrátí stav menu na mobilu.
 *
 * @returns `null` mimo rám aplikace (stránky bez navigace).
 */
export function useMobileMenu(): MobileMenuState | null {
  return useContext(MobileMenuContext);
}

/**
 * Vykreslí tlačítko Menu do hlavičky stránky na mobilu.
 *
 * Mimo rám aplikace se nezobrazí. Na stránkách, které jsou jen v menu
 * (Nastavení peněženky, Profil), je zvýrazněné jako aktivní položka.
 */
export function MobileMenuButton() {
  const menu = useMobileMenu();
  const pathname = usePathname();

  if (!menu) {
    return null;
  }

  const isMenuPageActive =
    pathname.split("/").includes("nastaveni") || pathname === "/profil";

  return (
    <button
      type="button"
      onClick={menu.open}
      aria-label="Menu"
      aria-expanded={menu.isOpen}
      aria-haspopup="dialog"
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full transition-colors md:hidden",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
        isMenuPageActive
          ? "bg-primary-subtle text-primary"
          : "bg-surface-subtle text-foreground-muted hover:bg-primary-subtle hover:text-primary",
      )}
    >
      <Menu size={20} aria-hidden="true" />
    </button>
  );
}
