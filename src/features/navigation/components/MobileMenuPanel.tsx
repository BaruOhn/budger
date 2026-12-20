"use client";

import { useEffect, useRef, type ReactNode } from "react";

import Link from "next/link";
import { Info, LogOut, Pencil, X, type LucideIcon } from "lucide-react";
import { signOut } from "next-auth/react";

import { Button } from "@/components/ui/Button";
import { TEXT } from "@/components/ui/typography";
import SolarIconsAttribution from "@/components/ui/SolarIconsAttribution";
import UserAvatar from "@/components/ui/UserAvatar";
import {
  getUserDisplayName,
  type UserMenuUser,
} from "@/components/ui/UserMenu";
import {
  useShowAbout,
  useThemeCycle,
} from "@/components/ui/use-account-actions";
import type { WalletData } from "@/features/wallets/types";
import { cn } from "@/lib/utils";

import { SETTINGS_NAV_ITEM } from "../constants";
import { useWalletNav } from "../use-wallet-nav";

import { WalletSwitcher } from "./WalletSwitcher";

/**
 * Menu na mobilu (pod 768 px, FE-1) přes celou obrazovku – otevře ho
 * tlačítko Menu vpravo v hlavičce stránky. Uspořádání vychází z wireframu
 * obrazovky Nastavení (11. 12. 2026): nahoře karta profilu, pod ní
 * peněženka, oddíl Nastavení a dole Odhlásit se. Stránky s obsahem
 * (i Asistent) jsou ve spodní liště, Historie se otevírá z Přehledu
 * (14. 12. 2026) – v menu zůstávají jen nastavení a účet.
 * Výběr stránky, křížek i Escape menu zavřou.
 */
export function MobileMenuPanel({
  walletId,
  wallets,
  user,
  onClose,
}: {
  walletId: string;
  wallets: WalletData[];
  user: UserMenuUser;
  onClose: () => void;
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const { hrefFor, isActive } = useWalletNav(walletId);

  const theme = useThemeCycle();

  const showAbout = useShowAbout();

  const displayName = getUserDisplayName(user);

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
      className={cn("fixed inset-0 z-50 flex flex-col bg-surface md:hidden")}
    >
      {/* Obsah se posouvá, Odhlásit se zůstává u spodního okraje. */}
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overflow-x-hidden px-4 pb-4 pt-5">
        <header className="flex shrink-0 items-center justify-between gap-3">
          <h2 id="mobile-menu-title" className={TEXT.title}>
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
          className="relative flex shrink-0 items-center gap-4 rounded-surface bg-surface-subtle p-5 transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <UserAvatar
            decorative
            size="lg"
            name={user.name}
            email={user.email}
            colors={user.avatarColors}
          />

          <span className="min-w-0 flex-1 pr-8">
            <span
              className={cn(TEXT.heading, "block truncate text-foreground")}
            >
              {displayName}
            </span>

            {user.email && user.email !== displayName && (
              <span
                className={cn(
                  TEXT.text,
                  "block truncate text-foreground-muted",
                )}
              >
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

        <SolarIconsAttribution compact className="mt-auto px-2 text-center" />
      </div>

      <div className="shrink-0 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2">
        <Button
          type="button"
          variant="danger"
          className="gap-2"
          onClick={() => signOut({ callbackUrl: "/login", redirect: true })}
        >
          <LogOut size={18} aria-hidden="true" />
          Odhlásit se
        </Button>
      </div>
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
      <h3 className={cn(TEXT.text, "mb-1 px-3 text-foreground-muted")}>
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
    TEXT.item,
    "flex min-h-14 w-full min-w-0 items-center gap-3 px-3 py-3 text-left",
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
        <span className={cn(TEXT.text, "shrink-0 text-foreground-muted")}>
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
