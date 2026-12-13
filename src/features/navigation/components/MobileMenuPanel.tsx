"use client";

import { useEffect, useRef, type ReactNode } from "react";

import Link from "next/link";
import { Info, LogOut, Pencil, X, type LucideIcon } from "lucide-react";
import { signOut } from "next-auth/react";

import { Button } from "@/components/ui/Button";
import { HEADING } from "@/components/ui/headings";
import SolarIconsAttribution from "@/components/ui/SolarIconsAttribution";
import UserAvatar from "@/components/ui/UserAvatar";
import {
  getUserDisplayName,
  type UserMenuUser,
} from "@/components/ui/UserMenu";
import { useShowAbout, useThemeCycle } from "@/components/ui/useAccountActions";
import type { WalletData } from "@/features/wallets/types";
import { cn } from "@/lib/utils";

import { PRIMARY_NAV, SETTINGS_NAV_ITEM } from "../constants";
import { useWalletNav } from "../useWalletNav";

import { WalletSwitcher } from "./WalletSwitcher";

/**
 * Menu na mobilu (pod 768 px, FE-1) přes celou obrazovku – otevře ho
 * Menu ve spodní liště. Uspořádání vychází z wireframu obrazovky
 * Nastavení (11. 12. 2026): nahoře karta profilu, pod ní peněženka,
 * pak oddíly s nadpisem (Analýza, Nastavení) a dole Odhlásit se.
 * Výběr stránky, křížek i Escape menu zavřou.
 */
export function MobileMenuPanel({
  walletId,
  wallets,
  user,
  assistantEnabled,
  onClose,
}: {
  walletId: string;
  wallets: WalletData[];
  user: UserMenuUser;
  assistantEnabled: boolean;
  onClose: () => void;
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const { hrefFor, isActive } = useWalletNav(walletId);

  const theme = useThemeCycle();

  const showAbout = useShowAbout();

  const displayName = getUserDisplayName(user);

  // Stránky, které nejsou ve spodní liště (Asistent jen s nastaveným AI).
  const analysisItems = PRIMARY_NAV.filter(
    (item) =>
      item.mobileMenuOnly && (!item.requiresAssistant || assistantEnabled),
  );

  // Po otevření fokus na zavření kvůli klávesnici a čtečce.
  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  // Escape menu zavře.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-menu-title"
      className={cn(
        "fixed inset-0 z-50 flex flex-col gap-6 md:hidden",
        // Podklad jako sidebar – menu je jeho mobilní podoba.
        "overflow-y-auto overflow-x-hidden bg-surface px-4 pt-5",
        "pb-[calc(1.5rem+env(safe-area-inset-bottom))]",
        "animate-in fade-in slide-in-from-bottom-4 duration-200",
      )}
    >
      <header className="flex shrink-0 items-center justify-between gap-3">
        <h2 id="mobile-menu-title" className={HEADING.page}>
          Menu
        </h2>

        {/* Stejné zavírací tlačítko jako v hlavičce oken. */}
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Zavřít menu"
          className="flex size-10 items-center justify-center rounded-full bg-surface-subtle text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      {/* Karta profilu – celá otevře profil, tužka ukazuje úpravu. */}
      <Link
        href="/profil"
        onClick={onClose}
        aria-label={`Profil: ${displayName}`}
        className="relative flex shrink-0 items-center gap-4 rounded-3xl bg-surface-subtle p-5 transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <UserAvatar
          decorative
          size="lg"
          name={user.name}
          email={user.email}
          colors={user.avatarColors}
        />

        <span className="min-w-0 flex-1 pr-8">
          <span className="block truncate text-lg font-black text-foreground">
            {displayName}
          </span>

          {user.email && user.email !== displayName && (
            <span className="block truncate text-sm font-semibold text-foreground-muted">
              {user.email}
            </span>
          )}
        </span>

        <Pencil
          size={18}
          aria-hidden="true"
          className="absolute right-5 top-5 text-foreground-muted"
        />
      </Link>

      <MenuSection title="Peněženka">
        <WalletSwitcher wallets={wallets} currentWalletId={walletId} />
      </MenuSection>

      <MenuSection title="Analýza">
        <MenuList>
          {analysisItems.map((item) => (
            <MenuRow
              key={item.name}
              icon={item.icon}
              label={item.name}
              href={hrefFor(item)}
              isActive={isActive(item)}
              onNavigate={onClose}
            />
          ))}
        </MenuList>
      </MenuSection>

      <MenuSection title="Nastavení">
        <MenuList>
          <MenuRow
            icon={SETTINGS_NAV_ITEM.icon}
            label={SETTINGS_NAV_ITEM.name}
            href={hrefFor(SETTINGS_NAV_ITEM)}
            isActive={isActive(SETTINGS_NAV_ITEM)}
            onNavigate={onClose}
          />

          {/* Motiv se přepne hned, menu zůstane otevřené. */}
          <MenuRow
            icon={theme.current.icon}
            label="Motiv"
            value={theme.current.label}
            ariaLabel={theme.label}
            onClick={theme.cycle}
          />

          <MenuRow icon={Info} label="O aplikaci" onClick={showAbout} />
        </MenuList>
      </MenuSection>

      <Button
        type="button"
        variant="danger"
        className="shrink-0 gap-2"
        onClick={() => signOut({ callbackUrl: "/login", redirect: true })}
      >
        <LogOut size={18} aria-hidden="true" />
        Odhlásit se
      </Button>

      <SolarIconsAttribution compact className="mt-auto px-2 text-center" />
    </div>
  );
}

/*
 * Oddíl menu s malým nadpisem (jako ve wireframu). Nadpis je menší
 * a lehčí než položky (14 px polotučně proti 16 px tučně), aby bylo
 * na první pohled vidět, co je skupina a co položka.
 */
function MenuSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="shrink-0">
      <h3 className="mb-1 px-3 text-sm font-semibold text-foreground-muted">
        {title}
      </h3>

      {children}
    </section>
  );
}

/*
 * Řádky oddělené linkou (jako ve wireframu). Linky končí na okrajích
 * obsahu menu, ke krajům obrazovky nesahají.
 */
function MenuList({ children }: { children: ReactNode }) {
  return <ul className="divide-y divide-border">{children}</ul>;
}

/**
 * Řádek menu jako řádek seznamu v aplikaci: ikona a tučný název,
 * při najetí podbarvený pás mezi linkami, aktuální stránka fialovou
 * ikonou a textem; vpravo případně hodnota (aktuální motiv). Odsazení
 * `px-3` zarovná ikonu s nadpisem oddílu.
 */
function MenuRow({
  icon: Icon,
  label,
  value,
  ariaLabel,
  href,
  isActive = false,
  onNavigate,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  value?: string;
  ariaLabel?: string;
  href?: string;
  isActive?: boolean;
  onNavigate?: () => void;
  onClick?: () => void;
}) {
  const className = cn(
    "flex min-h-14 w-full min-w-0 items-center gap-3 px-3 py-3 text-left text-base font-bold",
    "transition-colors duration-200 hover:bg-surface-hover",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring",
    isActive ? "text-primary" : "text-foreground",
  );

  const content = (
    <>
      <Icon
        size={22}
        aria-hidden="true"
        className={cn("shrink-0", !isActive && "text-foreground-muted")}
      />

      <span className="min-w-0 flex-1 break-words">{label}</span>

      {value && (
        <span className="shrink-0 text-sm font-semibold text-foreground-muted">
          {value}
        </span>
      )}
    </>
  );

  return (
    <li>
      {href ? (
        <Link
          href={href}
          onClick={onNavigate}
          aria-current={isActive ? "page" : undefined}
          className={className}
        >
          {content}
        </Link>
      ) : (
        <button
          type="button"
          onClick={onClick}
          aria-label={ariaLabel}
          className={className}
        >
          {content}
        </button>
      )}
    </li>
  );
}
