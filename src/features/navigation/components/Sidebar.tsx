// src/features/navigation/components/Sidebar.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  usePathname,
  useSearchParams,
} from "next/navigation";
import { ArrowLeft, Moon, Sun, type LucideIcon } from "lucide-react";
import { useTheme } from "next-themes";

import Brand from "@/components/ui/Brand";
import { PRIMARY_NAV, SETTINGS_GROUPS } from "@/features/navigation/constants";
import { cn } from "@/lib/utils";

import {
  HISTORY_MONTH_QUERY_PARAM,
} from "@/lib/history/period";

import type { NavItem } from "../types";

type NavLinkItem = Extract<NavItem, { type: "link" }>;

type SidebarProps = {
  walletId: string;
  walletName: string;
};

export const Sidebar = ({ walletId, walletName }: SidebarProps) => {
  const pathname = usePathname();
  const searchParams =
    useSearchParams();

  const selectedMonth =
    searchParams.get(
      HISTORY_MONTH_QUERY_PARAM,
    );
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = resolvedTheme === "dark";

  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  const buildPath = (
    path: string,
  ) => {
    if (path === "/") {
      return `/${walletId}`;
    }

    const normalizedPath =
      path.startsWith("/")
        ? path
        : `/${path}`;

    return `/${walletId}${normalizedPath}`;
  };

  const addSelectedMonth = (
    href: string,
  ) => {
    if (!selectedMonth) {
      return href;
    }

    const params =
      new URLSearchParams();

    params.set(
      HISTORY_MONTH_QUERY_PARAM,
      selectedMonth,
    );

    return `${href}?${params.toString()}`;
  };

  return (
    <aside className="flex h-full min-h-0 w-80 shrink-0 flex-col bg-surface p-5">
      <header className="shrink-0 border-b border-border pb-5">
        <Brand />

        <div className="mt-5 ml-3 min-w-0">
          <Link
            href="/penezenky"
            className="-ml-2 inline-flex h-9 items-center gap-2 rounded-3xl px-2 text-sm font-medium text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground"
          >
            <ArrowLeft size={17} className="shrink-0 transition-transform group-hover:-translate-x-0.5" />
            <span>Zpět na peněženky</span>
          </Link>

          <h2 className="mt-2 truncate text-lg font-bold leading-tight text-foreground" title={walletName}>
            {walletName}
          </h2>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto pt-4">
        <nav aria-label="Hlavní navigace">
          <ul className="space-y-1">
            {PRIMARY_NAV.map((item) => {
              if (item.type !== "link") return null;

              const fullPath =
                buildPath(item.href);

              const fullHref =
                addSelectedMonth(
                  fullPath,
                );

              return (
                <li key={item.name}>
                  <SidebarLink
                    item={item}
                    fullHref={fullHref}
                    isActive={isItemActive(
                      fullPath,
                      pathname,
                      walletId,
                    )}
                  />
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-6 space-y-6 pb-2">
          {SETTINGS_GROUPS.map((group) => (
            <section key={group.title}>
              <h3 className="mb-2 px-4 text-[10px] font-bold uppercase tracking-[0.18em] text-foreground-disabled">
                {group.title}
              </h3>

              <ul className="space-y-1">
                {group.items.map((item) => {
                  if (item.type === "action") {
                    return (
                      <li key={item.name}>
                        <SidebarActionButton
                          icon={!mounted ? Moon : isDark ? Sun : Moon}
                          label={!mounted ? "Režim" : isDark ? "Světlý režim" : "Tmavý režim"}
                          onClick={toggleTheme}
                        />
                      </li>
                    );
                  }

                  const fullPath =
                    buildPath(item.href);

                  const fullHref =
                    addSelectedMonth(
                      fullPath,
                    );

                  return (
                    <li key={item.name}>
                      <SidebarLink
                        item={item}
                        fullHref={fullHref}
                        variant="secondary"
                        isActive={isItemActive(
                          fullPath,
                          pathname,
                          walletId,
                        )}
                      />
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </aside>
  );
};

function SidebarLink({
  item,
  fullHref,
  variant = "primary",
  isActive,
}: {
  item: NavLinkItem;
  fullHref: string;
  variant?: "primary" | "secondary";
  isActive: boolean;
}) {
  const isPrimary = variant === "primary";
  const Icon = item.icon;

  return (
    <Link
      href={fullHref}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "group flex w-full min-w-0 items-center gap-3 rounded-3xl px-3 transition-[background-color,color,transform] duration-200",
        isPrimary ? "h-11 text-base font-bold" : "h-10 text-sm font-medium",
        isActive && isPrimary && "bg-primary text-primary-foreground shadow-sm",
        isActive && !isPrimary && "bg-primary-subtle text-primary",
        !isActive && "text-foreground hover:bg-surface-hover",
      )}
    >
      <Icon
        size={isPrimary ? 21 : 18}
        className={cn(
          "shrink-0 transition-transform duration-200 group-hover:scale-105",
          !isActive && "text-foreground-muted",
        )}
      />

      <span className="min-w-0 flex-1 truncate">{item.name}</span>
    </Link>
  );
}

function SidebarActionButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex h-10 w-full min-w-0 items-center gap-3 rounded-3xl px-3 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover"
    >
      <Icon
        size={18}
        className="shrink-0 text-foreground-muted transition-[transform,color] duration-200 group-hover:scale-105 group-hover:text-primary"
      />

      <span className="min-w-0 flex-1 truncate text-left">{label}</span>
    </button>
  );
}

function isItemActive(fullHref: string, pathname: string, walletId: string) {
  if (fullHref === `/${walletId}`) return pathname === fullHref;

  return pathname === fullHref || pathname.startsWith(`${fullHref}/`);
}