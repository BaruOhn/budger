"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { Info, LogOut, Pencil, X, type LucideIcon } from "lucide-react";
import { signOut } from "next-auth/react";

import { FOCUSABLE_SELECTOR } from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import SolarIconsAttribution from "@/components/ui/SolarIconsAttribution";
import { TEXT } from "@/components/ui/typography";
import UserAvatar from "@/components/ui/UserAvatar";
import type { WalletData } from "@/features/wallets/types";
import { cn } from "@/lib/utils";

import { SETTINGS_NAV_ITEM } from "../constants";
import { useShowAbout, useThemeCycle } from "../use-account-actions";
import { useWalletNav } from "../use-wallet-nav";
import { getUserDisplayName, type UserMenuUser } from "./UserMenu";
import WalletSwitcher from "./WalletSwitcher";

/**
 * Vykreslí menu na mobilu přes celou obrazovku: profil, peněženku,
 * nastavení a odhlášení.
 *
 * Stránky pro práci s penězi jsou ve spodní liště, v menu zůstávají jen
 * nastavení a účet.
 */
export default function MobileMenuPanel({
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
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const { hrefFor, isActive } = useWalletNav(walletId);
  const theme = useThemeCycle();
  const showAbout = useShowAbout();
  const displayName = getUserDisplayName(user);

  // Fokus přesuneme do menu, aby s ním mohla pracovat klávesnice a čtečka.
  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const panel = panelRef.current;
      const active = document.activeElement;
      // Po kliknutí na prázdné místo menu je fokus na `body`.
      const focusInMenu =
        !active || active === document.body || panel?.contains(active);

      // Nabídky a okna otevřené z menu jsou v portálu a klávesy si řeší samy.
      if (!panel || !focusInMenu) {
        return;
      }

      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      // Tab nesmí odejít na stránku zakrytou menu.
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((element) => element.offsetParent !== null);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      const outside = !panel.contains(active);

      if (event.shiftKey && (active === first || outside)) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && (active === last || outside)) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-menu-title"
      className={cn("fixed inset-0 z-50 flex flex-col bg-surface md:hidden")}
    >
      {/* Posouvá se jen obsah, Odhlásit se zůstává u spodního okraje. */}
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

function MenuList({ children }: { children: ReactNode }) {
  return <ul className="divide-y divide-border">{children}</ul>;
}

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
    // Odsazení `px-3` zarovná ikonu s nadpisem oddílu.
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

      <span className="min-w-0 flex-1 wrap-break-word">{label}</span>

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
