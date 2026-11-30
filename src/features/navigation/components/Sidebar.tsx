"use client";

import { useState } from "react";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowLeft, PanelLeftClose, PanelLeftOpen } from "lucide-react";

import Brand from "@/components/ui/Brand";
import SolarIconsAttribution from "@/components/ui/SolarIconsAttribution";
import { UserMenu, type UserMenuUser } from "@/components/ui/UserMenu";
import { PRIMARY_NAV, SETTINGS_GROUPS } from "@/features/navigation/constants";
import { cn } from "@/lib/utils";

import { HISTORY_MONTH_QUERY_PARAM } from "@/lib/history/period";

import { saveSidebarCollapsed } from "../sidebar-state";

import type { NavItem } from "../types";

type SidebarProps = {
  walletId: string;
  walletName: string;
  user: UserMenuUser;

  // Výchozí stav z cookie, aby server vykreslil správnou šířku.
  initialCollapsed: boolean;
};

export const Sidebar = ({
  walletId,
  walletName,
  user,
  initialCollapsed,
}: SidebarProps) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [collapsed, setCollapsed] = useState(initialCollapsed);

  const selectedMonth = searchParams.get(HISTORY_MONTH_QUERY_PARAM);

  const toggleCollapsed = () => {
    const next = !collapsed;

    setCollapsed(next);
    saveSidebarCollapsed(next);
  };

  const buildPath = (path: string) => {
    if (path === "/") {
      return `/${walletId}`;
    }

    const normalizedPath = path.startsWith("/") ? path : `/${path}`;

    return `/${walletId}${normalizedPath}`;
  };

  const addSelectedMonth = (
    href: string,
    preserveMonth: boolean | undefined,
  ) => {
    if (!preserveMonth || !selectedMonth) {
      return href;
    }

    const params = new URLSearchParams();

    params.set(HISTORY_MONTH_QUERY_PARAM, selectedMonth);

    return `${href}?${params.toString()}`;
  };

  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  const toggleLabel = collapsed ? "Rozbalit menu" : "Sbalit menu";

  return (
    <aside
      className={cn(
        "flex h-full min-h-0 shrink-0 flex-col bg-surface",
        "transition-[width] duration-200",
        collapsed ? "w-20 px-3 py-5" : "w-80 p-5",
      )}
    >
      <header className="shrink-0 border-b border-border pb-5">
        <div
          className={cn(
            "flex items-center gap-2",
            collapsed ? "flex-col" : "justify-between",
          )}
        >
          <Link
            href={`/${walletId}`}
            aria-label="Budger – Přehled"
            className="rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Brand compact={collapsed} />
          </Link>

          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={toggleLabel}
            aria-expanded={!collapsed}
            title={toggleLabel}
            className="flex size-9 shrink-0 items-center justify-center rounded-3xl text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground"
          >
            <ToggleIcon size={19} aria-hidden="true" />
          </button>
        </div>

        {collapsed ? (
          <Link
            href="/penezenky"
            aria-label="Zpět na peněženky"
            title={`Zpět na peněženky (${walletName})`}
            className="mx-auto mt-3 flex size-10 items-center justify-center rounded-3xl text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground"
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </Link>
        ) : (
          <div className="mt-5 ml-3 min-w-0">
            <Link
              href="/penezenky"
              className="-ml-2 inline-flex h-9 items-center gap-2 rounded-3xl px-2 text-sm font-medium text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground"
            >
              <ArrowLeft size={17} className="shrink-0" aria-hidden="true" />
              <span>Zpět na peněženky</span>
            </Link>

            <h2
              className="mt-2 truncate text-lg font-bold leading-tight text-foreground"
              title={walletName}
            >
              {walletName}
            </h2>
          </div>
        )}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden pt-4">
        <nav aria-label="Hlavní navigace">
          <ul className="space-y-1">
            {PRIMARY_NAV.map((item) => {
              const fullPath = buildPath(item.href);

              const fullHref = addSelectedMonth(fullPath, item.preserveMonth);

              return (
                <li key={item.name}>
                  <SidebarLink
                    item={item}
                    fullHref={fullHref}
                    collapsed={collapsed}
                    isActive={isItemActive(fullPath, pathname, walletId)}
                  />
                </li>
              );
            })}
          </ul>

          <div className="mt-6 space-y-6 pb-2">
            {SETTINGS_GROUPS.map((group) => (
              <section key={group.title}>
                {/* Ve sbaleném menu skupinu odděluje jen čára. */}
                <h3
                  className={cn(
                    collapsed
                      ? "sr-only"
                      : "mb-2 px-4 text-[10px] font-bold uppercase tracking-[0.18em] text-foreground-disabled",
                  )}
                >
                  {group.title}
                </h3>

                {collapsed && (
                  <div
                    aria-hidden="true"
                    className="mx-auto mb-2 h-px w-8 bg-border"
                  />
                )}

                <ul className="space-y-1">
                  {group.items.map((item) => {
                    const fullPath = buildPath(item.href);

                    const fullHref = addSelectedMonth(
                      fullPath,
                      item.preserveMonth,
                    );

                    return (
                      <li key={item.name}>
                        <SidebarLink
                          item={item}
                          fullHref={fullHref}
                          variant="secondary"
                          collapsed={collapsed}
                          isActive={isItemActive(fullPath, pathname, walletId)}
                        />
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </nav>
      </div>

      <footer className="shrink-0 space-y-3 border-t border-border pt-4">
        <UserMenu user={user} variant="sidebar" collapsed={collapsed} />

        {/*
         * Licence CC BY 4.0 vyžaduje uvést autora ikon kategorií.
         * Ve sbaleném menu je plné znění v okně „O aplikaci“
         * v uživatelském menu.
         */}
        {!collapsed && <SolarIconsAttribution compact className="px-2" />}
      </footer>
    </aside>
  );
};

function SidebarLink({
  item,
  fullHref,
  variant = "primary",
  collapsed,
  isActive,
}: {
  item: NavItem;
  fullHref: string;
  variant?: "primary" | "secondary";
  collapsed: boolean;
  isActive: boolean;
}) {
  const isPrimary = variant === "primary";
  const Icon = item.icon;

  return (
    <Link
      href={fullHref}
      aria-current={isActive ? "page" : undefined}
      // Ve sbaleném menu je název vidět jako tooltip po najetí myší.
      title={collapsed ? item.name : undefined}
      className={cn(
        "group flex w-full min-w-0 items-center gap-3 rounded-3xl transition-[background-color,color,transform] duration-200",
        collapsed ? "justify-center px-0" : "px-3",
        isPrimary ? "h-11 text-base font-bold" : "h-10 text-sm font-medium",
        isActive && isPrimary && "bg-primary text-primary-foreground shadow-sm",
        isActive && !isPrimary && "bg-primary-subtle text-primary",
        !isActive && "text-foreground hover:bg-surface-hover",
      )}
    >
      <Icon
        size={isPrimary ? 21 : 18}
        aria-hidden="true"
        className={cn(
          "shrink-0 transition-transform duration-200 group-hover:scale-105",
          !isActive && "text-foreground-muted",
        )}
      />

      {/* Čtečka obrazovky přečte název i ve sbaleném menu. */}
      <span className={cn(collapsed ? "sr-only" : "min-w-0 flex-1 truncate")}>
        {item.name}
      </span>
    </Link>
  );
}

function isItemActive(fullHref: string, pathname: string, walletId: string) {
  if (fullHref === `/${walletId}`) return pathname === fullHref;

  return pathname === fullHref || pathname.startsWith(`${fullHref}/`);
}
