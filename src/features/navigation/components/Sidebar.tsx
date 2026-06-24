"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun, Wallet, ChevronDown, LogOut } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { PRIMARY_NAV, SETTINGS_GROUPS } from "@/features/navigation/constants";
import { NavItem } from "../types";

type NavLinkItem = Extract<NavItem, { type: "link" }>;

export const Sidebar = ({
  walletId,
  walletName
}: {
  walletId: string;
  walletName: string;
}) => {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const isDark = resolvedTheme === "dark";
  const toggleTheme = () => setTheme(isDark ? "light" : "dark");

  const buildHref = (path: string) => {
    if (path === "/") return `/${walletId}`;
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    return `/${walletId}${normalizedPath}`;
  };

  return (
    <aside className="flex h-full w-80 flex-col bg-surface p-6 border-r border-border/20">

      {/* Decentní logo nahoře */}
      <div className="mb-6 flex items-center gap-2 px-2">
        <h1 className="text-xl font-black tracking-tight text-foreground">
          Budger<span className="text-accent">.</span>
        </h1>
      </div>

      {/* NOVÉ: Workspace Switcher (Přepínač peněženek) */}
      <div className="mb-8 px-2">
        <div className="group relative z-50">
          <button className="flex w-full items-center justify-between rounded-2xl bg-background p-3 transition-colors border border-border/40 hover:border-accent/40 hover:bg-accent/5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-white shadow-md shadow-accent/20">
                <Wallet size={20} strokeWidth={2.5} />
              </div>

              <div className="flex flex-col items-start min-w-0">
                <span className="text-[10px] font-black uppercase tracking-widest text-foreground-muted">
                  Aktuální peněženka
                </span>
                <span className="text-sm font-bold text-foreground truncate w-32 text-left">
                  {walletName}
                </span>
              </div>
            </div>

            <ChevronDown
              size={18}
              className="text-foreground-muted transition-transform group-hover:rotate-180"
            />
          </button>

          {/* Neviditelný hover most mezi tlačítkem a dropdownem */}
          <div className="absolute left-0 top-full h-2 w-full" />

          {/* Dropdown menu */}
          <div className="absolute left-0 top-[calc(100%+0.5rem)] hidden w-full flex-col overflow-hidden rounded-2xl bg-surface border border-border/50 shadow-xl group-hover:flex">
            <Link
              href="/penezenky"
              className="px-4 py-3 text-sm font-bold text-foreground hover:bg-surface-hover transition-colors"
            >
              Změnit peněženku
            </Link>

            <Link
              href="/penezenky"
              className="px-4 py-3 text-sm font-bold text-accent hover:bg-surface-hover border-t border-border/30 transition-colors"
            >
              Spravovat peněženky
            </Link>
          </div>
        </div>
      </div>

      {/* Navigace */}
      <div className="flex flex-1 flex-col gap-8 overflow-y-auto">
        <nav aria-label="Hlavní navigace">
          <ul className="space-y-0.5">
            {PRIMARY_NAV.map((item) => {
              if (item.type !== "link") return null;
              const fullHref = buildHref(item.href);

              return (
                <li key={item.name}>
                  <SidebarLink
                    item={item}
                    fullHref={fullHref}
                    isActive={isItemActive(fullHref, pathname, walletId)}
                  />
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Nastavení a Logout */}
        <div className="space-y-8">
          {SETTINGS_GROUPS.map((group) => (
            <div key={group.title} className="space-y-3">
              <h3 className="px-4 text-[11px] font-bold uppercase tracking-widest text-foreground-muted/60">
                {group.title}
              </h3>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  if (item.type === "action") {
                    return (
                      <li key={item.name}>
                        <SidebarActionButton
                          icon={!mounted ? Moon : (isDark ? Sun : Moon)}
                          label={!mounted ? "Režim" : (isDark ? "Světlý režim" : "Tmavý režim")}
                          onClick={toggleTheme}
                        />
                      </li>
                    );
                  }

                  const fullHref = buildHref(item.href);

                  return (
                    <li key={item.name}>
                      <SidebarLink
                        item={item}
                        fullHref={fullHref}
                        variant="secondary"
                        isActive={isItemActive(fullHref, pathname, walletId)}
                      />
                    </li>
                  );
                })}
              </ul>
            </div>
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
  isActive
}: {
  item: NavLinkItem,
  fullHref: string,
  variant?: "primary" | "secondary",
  isActive: boolean
}) {
  const isPrimary = variant === "primary";

  return (
    <Link
      href={fullHref}
      className={cn(
        "group flex items-center gap-3.5 rounded-xl px-4 transition-all duration-200",
        isPrimary ? "py-3 font-bold" : "py-2.5 text-sm font-semibold",
        isActive
          ? (isPrimary ? "bg-accent text-white shadow-md" : "bg-primary text-foreground")
          : "text-foreground hover:bg-surface-hover"
      )}
    >
      <item.icon size={isPrimary ? 22 : 18} className={cn("transition-transform group-hover:scale-110", isActive ? "" : "text-foreground-muted")} />
      <span>{item.name}</span>
    </Link>
  );
}

function SidebarActionButton({
  icon: Icon,
  label,
  onClick
}: {
  icon: any;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center gap-3.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-foreground transition-all hover:bg-surface-hover hover:text-foreground"
    >
      <Icon size={18} className="text-foreground-muted transition-transform group-hover:scale-110" />
      <span>{label}</span>
    </button>
  );
}

function isItemActive(fullHref: string, pathname: string, walletId: string) {
  if (fullHref === `/${walletId}`) {
    return pathname === `/${walletId}`;
  }
  return pathname.startsWith(fullHref);
}