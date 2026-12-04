"use client";

import { useCallback, useId, useRef, useState } from "react";

import Link from "next/link";

import {
  ChevronUp,
  Info,
  LogOut,
  Monitor,
  Moon,
  Sun,
  User as UserIcon,
  type LucideIcon,
} from "lucide-react";

import { useTheme } from "next-themes";
import { signOut } from "next-auth/react";

import { useDialog } from "@/components/modals/DialogProvider";
import SolarIconsAttribution from "@/components/ui/SolarIconsAttribution";
import { useDismiss } from "@/components/ui/useDismiss";

import { cn } from "@/lib/utils";

// Jméno se načítá ze serveru (z databáze), ne ze session v JWT,
// která by po úpravě profilu ukazovala staré jméno.
export interface UserMenuUser {
  name: string | null;
  email: string | null;
}

interface UserMenuProps {
  user: UserMenuUser;

  // Dole v sidebaru se nabídka otevírá nahoru, v horní liště dolů.
  variant: "sidebar" | "header";

  // Ve sbaleném sidebaru je vidět jen iniciála.
  collapsed?: boolean;
}

/*
 * Volba motivu (FE-13): „Systém“ se řídí nastavením zařízení. Položka
 * v menu ukazuje aktuální volbu a kliknutí přepne na další v pořadí
 * Systém → Světlý → Tmavý → Systém.
 */
const THEME_OPTIONS: { value: string; label: string; icon: LucideIcon }[] = [
  { value: "system", label: "Systém", icon: Monitor },
  { value: "light", label: "Světlý", icon: Sun },
  { value: "dark", label: "Tmavý", icon: Moon },
];

function getThemeOptionIndex(theme: string | undefined): number {
  // Neznámá nebo ještě nenačtená volba se bere jako „Systém“ (výchozí).
  return Math.max(
    0,
    THEME_OPTIONS.findIndex((option) => option.value === theme),
  );
}

function getInitial(user: UserMenuUser): string {
  const source = user.name?.trim() || user.email?.trim() || "?";

  return source.charAt(0).toLocaleUpperCase("cs-CZ");
}

export function UserMenu({ user, variant, collapsed = false }: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  /*
   * `theme` je uložená volba (i „system“), ne skutečně použitý motiv.
   * Nabídka se vykreslí až po kliknutí, takže na serveru (kde volba
   * není známá) se nikdy nevykresluje – nehrozí nesoulad hydratace.
   */
  const { theme, setTheme } = useTheme();

  const themeIndex = getThemeOptionIndex(theme);

  const currentTheme = THEME_OPTIONS[themeIndex];

  const nextTheme = THEME_OPTIONS[(themeIndex + 1) % THEME_OPTIONS.length];

  const ThemeIcon = currentTheme.icon;

  const dialog = useDialog();

  const menuId = useId();

  const containerRef = useRef<HTMLDivElement>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);

  const displayName = user.name?.trim() || user.email || "Uživatel";

  const isSidebar = variant === "sidebar";

  const close = useCallback(() => setIsOpen(false), []);

  // Klik mimo nabídku nebo Escape ji zavře (FE-8).
  useDismiss(isOpen, close, containerRef, triggerRef);

  const showAbout = () => {
    setIsOpen(false);

    void dialog.alert({
      title: "O aplikaci",
      description: (
        <div className="space-y-3">
          <p>Budger – aplikace pro správu osobních financí.</p>

          <SolarIconsAttribution className="text-foreground-muted" />
        </div>
      ),
      tone: "info",
      confirmLabel: "Zavřít",
    });
  };

  const itemClassName = cn(
    "flex w-full items-center gap-3",
    "rounded-3xl px-3 py-2.5",
    "text-sm font-bold text-foreground",
    "transition-colors hover:bg-surface-hover",
  );

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-label={`Uživatelské menu: ${displayName}`}
        title={collapsed ? displayName : undefined}
        className={cn(
          "flex items-center gap-3",
          "rounded-3xl",
          "transition-[background-color,color]",
          isSidebar && !collapsed && "w-full px-2 py-2 text-left",
          (!isSidebar || collapsed) && "justify-center p-1",
          isOpen ? "bg-primary-subtle" : "hover:bg-surface-hover",
        )}
      >
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-sm font-black text-primary"
        >
          {getInitial(user)}
        </span>

        {isSidebar && !collapsed && (
          <>
            <span className="min-w-0 flex-1 truncate text-sm font-bold text-foreground">
              {displayName}
            </span>

            <ChevronUp
              size={16}
              aria-hidden="true"
              className={cn(
                "shrink-0 text-foreground-muted transition-transform",
                !isOpen && "rotate-180",
              )}
            />
          </>
        )}
      </button>

      {isOpen && (
        <div
          id={menuId}
          className={cn(
            "absolute z-50 w-64",
            "rounded-3xl border border-border",
            "bg-surface p-2 shadow-2xl",
            "animate-in fade-in zoom-in-95 duration-200",
            isSidebar
              ? "bottom-full left-0 mb-2 origin-bottom-left"
              : "right-0 top-full mt-3 origin-top-right",
          )}
        >
          <Link
            href="/profil"
            onClick={() => setIsOpen(false)}
            className={itemClassName}
          >
            <UserIcon size={18} className="text-foreground-muted" />

            <span className="min-w-0 flex-1">
              <span className="block truncate">{displayName}</span>

              <span className="block text-xs font-medium text-foreground-muted">
                Zobrazit profil
              </span>
            </span>
          </Link>

          <div className="my-1 border-t border-border" />

          {/*
           * Jedna položka s aktuální volbou; menu zůstane otevřené,
           * takže je hned vidět nový text i změna na stránce.
           */}
          <button
            type="button"
            onClick={() => setTheme(nextTheme.value)}
            aria-label={`Motiv: ${currentTheme.label}. Přepnout na ${nextTheme.label}`}
            className={itemClassName}
          >
            <ThemeIcon size={18} className="text-foreground-muted" />

            <span>Motiv: {currentTheme.label}</span>
          </button>

          <button type="button" onClick={showAbout} className={itemClassName}>
            <Info size={18} className="text-foreground-muted" />

            <span>O aplikaci</span>
          </button>

          <div className="my-1 border-t border-border" />

          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login", redirect: true })}
            className={cn(itemClassName, "text-danger hover:bg-danger-subtle")}
          >
            <LogOut size={18} />

            <span>Odhlásit se</span>
          </button>
        </div>
      )}
    </div>
  );
}
