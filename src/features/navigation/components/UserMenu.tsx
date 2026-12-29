"use client";

import { useCallback, useId, useRef, useState } from "react";
import Link from "next/link";
import { Info, LogOut, MoreHorizontal, User as UserIcon } from "lucide-react";
import { signOut } from "next-auth/react";

import { FOCUS_RING } from "@/components/ui/focus-ring";
import UserAvatar from "@/components/ui/UserAvatar";
import { TEXT } from "@/components/ui/typography";
import { useDismiss } from "@/components/ui/use-dismiss";
import type { AvatarColors } from "@/lib/avatar-colors";
import { cn } from "@/lib/utils";

import { useShowAbout, useThemeCycle } from "../use-account-actions";

export interface UserMenuUser {
  name: string | null;
  email: string | null;
  avatarColors: AvatarColors | null;
}

interface UserMenuProps {
  user: UserMenuUser;

  // Dole v sidebaru se nabídka otevírá nahoru, v horní liště dolů.
  variant: "sidebar" | "header";
}

export function getUserDisplayName(user: UserMenuUser): string {
  return user.name?.trim() || user.email || "Uživatel";
}

export function UserMenu({ user, variant }: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const theme = useThemeCycle();
  const ThemeIcon = theme.current.icon;
  const showAbout = useShowAbout();
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const displayName = getUserDisplayName(user);
  const isSidebar = variant === "sidebar";
  const close = useCallback(() => setIsOpen(false), []);
  useDismiss(isOpen, close, containerRef, triggerRef);

  const itemClassName = cn(
    "flex w-full items-center gap-3",
    "rounded-inner px-3 py-2.5",
    TEXT.strong,
    "text-foreground",
    "transition-colors hover:bg-surface-raised-hover",
    FOCUS_RING.line,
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
        title={displayName}
        className={cn(
          "flex items-center gap-3",
          "rounded-surface",
          "transition-[background-color,color]",
          FOCUS_RING.line,
          isSidebar
            ? "w-full px-2 py-2 text-left sidebar-compact:w-auto sidebar-compact:justify-center sidebar-compact:p-1"
            : "justify-center p-1",
          isOpen ? "bg-primary-subtle" : "hover:bg-surface-hover",
        )}
      >
        <UserAvatar
          decorative
          name={user.name}
          email={user.email}
          colors={user.avatarColors}
        />

        {isSidebar && (
          <>
            <span
              className={cn(
                TEXT.strong,
                "min-w-0 flex-1 truncate text-foreground sidebar-compact:hidden",
              )}
            >
              {displayName}
            </span>

            <MoreHorizontal
              size={18}
              aria-hidden="true"
              className="shrink-0 text-foreground-muted sidebar-compact:hidden"
            />
          </>
        )}
      </button>

      {isOpen && (
        <div
          id={menuId}
          className={cn(
            "absolute z-50 w-64",
            "rounded-surface",
            // Vyvýšená plocha, menu se otevírá nad sidebarem se stejným podkladem.
            "bg-surface-raised p-2 shadow-overlay",
            isSidebar
              ? "bottom-full left-0 mb-2 origin-bottom-left"
              : "right-0 top-full mt-3 origin-top-right",
          )}
        >
          <Link href="/profil" onClick={close} className={itemClassName}>
            <UserIcon
              size={18}
              aria-hidden="true"
              className="text-foreground-muted"
            />

            <span className="min-w-0 flex-1">
              <span className="block truncate">{displayName}</span>

              <span className={cn(TEXT.caption, "block")}>Zobrazit profil</span>
            </span>
          </Link>

          <div className="my-1 border-t border-border" />

          {/* Menu necháme otevřené, aby byla hned vidět změna motivu. */}
          <button
            type="button"
            onClick={theme.cycle}
            aria-label={theme.label}
            className={itemClassName}
          >
            <ThemeIcon
              size={18}
              aria-hidden="true"
              className="text-foreground-muted"
            />

            <span>Motiv: {theme.current.label}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              close();
              showAbout();
            }}
            className={itemClassName}
          >
            <Info
              size={18}
              aria-hidden="true"
              className="text-foreground-muted"
            />

            <span>O aplikaci</span>
          </button>

          <div className="my-1 border-t border-border" />

          <button
            type="button"
            onClick={() =>
              signOut({ callbackUrl: "/prihlaseni", redirect: true })
            }
            className={cn(itemClassName, "text-danger hover:bg-danger-subtle")}
          >
            <LogOut size={18} aria-hidden="true" />

            <span>Odhlásit se</span>
          </button>
        </div>
      )}
    </div>
  );
}
